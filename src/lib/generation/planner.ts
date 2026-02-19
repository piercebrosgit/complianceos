import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { GoogleGenerativeAI } from '@google/generative-ai';
import type { ChapterIntentCard, SectionContract, SectionSkeleton } from '@/types/generation';
import { getSectionContract } from '@/lib/utils/dso-accessors';
import { DEFAULT_STYLE_PROFILE } from '@/types/generation';
import { generateJSON } from '@/lib/ai/gemini';
import { PLANNER_SYSTEM_PROMPT, buildPlannerPrompt } from '@/lib/ai/prompts/planner';

/** Shape of the JSON response from the planner LLM call. */
interface PlannerResponse {
  facts: Array<{
    key: string;
    value: string;
    data_type: string;
    confidence: number;
  }>;
  sections: Array<{
    title: string;
    depth: number;
    order_index: number;
    parent_index: number | null;
    contract: SectionContract;
    skeleton?: SectionSkeleton;
  }>;
  chapterIntentCards: Array<{
    title: string;
    purpose: string;
    themes: string[];
    keyPoints: string[];
  }>;
}

/** Result returned to the caller after planning completes. */
export interface PlanDocumentResult {
  facts: Array<{ id: string; key: string; value: string; data_type: string; confidence: number }>;
  sections: Array<{ id: string; title: string; depth: number; order_index: number; chapterId: string | null }>;
  chapterIntentCards: ChapterIntentCard[];
  tokensUsed: { prompt: number; completion: number };
}

/**
 * Runs the planning phase: sends document metadata + context to the LLM and
 * persists the resulting facts, sections, and DSO into the database.
 */
export async function planDocument(
  supabase: SupabaseClient<Database>,
  documentId: string,
  geminiClient: GoogleGenerativeAI
): Promise<PlanDocumentResult> {
  // 1. Fetch the document and its context sources
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('id, org_id, title, doc_type, description, global_prompt, template_id')
    .eq('id', documentId)
    .single();

  if (docError || !doc) {
    throw new Error(`Failed to fetch document ${documentId}: ${docError?.message}`);
  }

  // 2. Fetch Q&A answers from existing facts (if any pre-existing from intake)
  const { data: existingFacts } = await supabase
    .from('document_facts')
    .select('key, value')
    .eq('document_id', documentId);

  const qaAnswers: Record<string, string> = {};
  for (const fact of existingFacts ?? []) {
    qaAnswers[fact.key] = fact.value;
  }

  // 3. Fetch context summaries from uploaded source documents
  const { data: sources } = await supabase
    .from('source_documents')
    .select('summary')
    .eq('document_id', documentId)
    .eq('status', 'ready');

  const contextSummaries = (sources ?? [])
    .map((s) => s.summary)
    .filter((s): s is string => s !== null);

  // 4. Fetch template outline if a template is referenced
  let templateOutline: string | undefined;
  if (doc.template_id) {
    const { data: templateSections } = await supabase
      .from('template_sections')
      .select('title, depth, order_index, contract')
      .eq('template_id', doc.template_id)
      .order('order_index', { ascending: true });

    if (templateSections && templateSections.length > 0) {
      templateOutline = templateSections
        .map((s) => {
          const indent = '  '.repeat(s.depth);
          const contract = getSectionContract(s.contract);
          const purpose = contract.purpose ? ` - ${contract.purpose}` : '';
          return `${indent}${s.order_index + 1}. ${s.title}${purpose}`;
        })
        .join('\n');
    }
  }

  // 5. Build the prompt and call Gemini
  const prompt = buildPlannerPrompt({
    docType: doc.doc_type,
    title: doc.title,
    description: doc.description ?? '',
    globalPrompt: doc.global_prompt ?? '',
    qaAnswers,
    contextSummaries,
    templateOutline,
  });

  const { data: plan, promptTokens, completionTokens } = await generateJSON<PlannerResponse>(
    prompt,
    {
      systemInstruction: PLANNER_SYSTEM_PROMPT,
      maxOutputTokens: 16384,
      temperature: 0.3,
    }
  );

  // 6. Persist facts
  const persistedFacts: PlanDocumentResult['facts'] = [];

  if (plan.facts.length > 0) {
    // Delete old facts first to avoid duplicates on re-plan
    await supabase
      .from('document_facts')
      .delete()
      .eq('document_id', documentId);

    const factRows = plan.facts.map((f) => ({
      document_id: documentId,
      org_id: doc.org_id,
      key: f.key,
      value: f.value,
      data_type: f.data_type,
      confidence: f.confidence,
      expose_value_to_model: true,
      source: 'planner',
    }));

    const { data: insertedFacts, error: factsError } = await supabase
      .from('document_facts')
      .insert(factRows)
      .select('id, key, value, data_type, confidence');

    if (factsError) {
      throw new Error(`Failed to persist facts: ${factsError.message}`);
    }

    persistedFacts.push(...(insertedFacts ?? []));
  }

  // 7. Persist sections
  // First, delete existing sections on re-plan
  await supabase
    .from('document_sections')
    .delete()
    .eq('document_id', documentId);

  // Identify chapters (depth === 0)
  const chapterIndices = plan.sections
    .map((s, i) => (s.depth === 0 ? i : -1))
    .filter((i) => i >= 0);

  // Insert chapters first to get their IDs
  const chapterRows = chapterIndices.map((idx) => ({
    document_id: documentId,
    org_id: doc.org_id,
    title: plan.sections[idx].title,
    depth: 0,
    order_index: plan.sections[idx].order_index,
    contract: JSON.parse(JSON.stringify(plan.sections[idx].contract ?? {})),
    skeleton: JSON.parse(JSON.stringify(plan.sections[idx].skeleton ?? {})),
    runtime_status: 'planned' as const,
  }));

  const insertedChapterIds: string[] = [];
  const chapterIdByOrderIndex: Record<number, string> = {};

  if (chapterRows.length > 0) {
    const { data: insertedChapters, error: chapError } = await supabase
      .from('document_sections')
      .insert(chapterRows)
      .select('id, order_index');

    if (chapError) {
      throw new Error(`Failed to persist chapters: ${chapError.message}`);
    }

    for (const ch of insertedChapters ?? []) {
      insertedChapterIds.push(ch.id);
      chapterIdByOrderIndex[ch.order_index] = ch.id;
    }
  }

  // Insert sub-sections with chapter_id references
  const subSections = plan.sections.filter((s) => s.depth > 0);

  const subSectionRows = subSections.map((s) => {
    // Find which chapter this section belongs to by looking backwards
    let chapterId: string | null = null;
    for (let i = s.order_index - 1; i >= 0; i--) {
      if (chapterIdByOrderIndex[i] !== undefined) {
        chapterId = chapterIdByOrderIndex[i];
        break;
      }
    }

    return {
      document_id: documentId,
      org_id: doc.org_id,
      title: s.title,
      depth: s.depth,
      order_index: s.order_index,
      chapter_id: chapterId,
      contract: JSON.parse(JSON.stringify(s.contract ?? {})),
      skeleton: JSON.parse(JSON.stringify(s.skeleton ?? {})),
      runtime_status: 'planned' as const,
    };
  });

  const persistedSections: PlanDocumentResult['sections'] = [];

  // Add chapters to persisted result
  for (const ch of chapterRows) {
    const id = chapterIdByOrderIndex[ch.order_index];
    if (id) {
      persistedSections.push({
        id,
        title: ch.title,
        depth: ch.depth,
        order_index: ch.order_index,
        chapterId: null,
      });
    }
  }

  if (subSectionRows.length > 0) {
    const { data: insertedSubs, error: subError } = await supabase
      .from('document_sections')
      .insert(subSectionRows)
      .select('id, title, depth, order_index, chapter_id');

    if (subError) {
      throw new Error(`Failed to persist sub-sections: ${subError.message}`);
    }

    for (const sub of insertedSubs ?? []) {
      persistedSections.push({
        id: sub.id,
        title: sub.title,
        depth: sub.depth,
        order_index: sub.order_index,
        chapterId: sub.chapter_id,
      });
    }
  }

  // Sort by order_index
  persistedSections.sort((a, b) => a.order_index - b.order_index);

  // 8. Build and persist chapter intent cards with real chapter IDs
  const chapterIntentCards: ChapterIntentCard[] = plan.chapterIntentCards.map((card, idx) => {
    const chapterId = insertedChapterIds[idx] ?? '';
    return {
      chapterId,
      title: card.title,
      purpose: card.purpose,
      themes: card.themes,
      keyPoints: card.keyPoints,
    };
  });

  // 9. Create/update the Document State Object
  const { data: existingDso } = await supabase
    .from('document_state_objects')
    .select('id')
    .eq('document_id', documentId)
    .single();

  const dsoPayload = {
    document_id: documentId,
    org_id: doc.org_id,
    glossary: {},
    entities: {},
    cross_references: [],
    style_profile: JSON.parse(JSON.stringify(DEFAULT_STYLE_PROFILE)),
    chapter_intent_cards: JSON.parse(JSON.stringify(chapterIntentCards)),
  };

  if (existingDso) {
    await supabase
      .from('document_state_objects')
      .update({
        chapter_intent_cards: dsoPayload.chapter_intent_cards,
        glossary: dsoPayload.glossary,
        entities: dsoPayload.entities,
        cross_references: dsoPayload.cross_references,
        style_profile: dsoPayload.style_profile,
      })
      .eq('document_id', documentId);
  } else {
    await supabase.from('document_state_objects').insert(dsoPayload);
  }

  // 10. Update document status
  await supabase
    .from('documents')
    .update({ status: 'generating' })
    .eq('id', documentId);

  return {
    facts: persistedFacts,
    sections: persistedSections,
    chapterIntentCards,
    tokensUsed: { prompt: promptTokens, completion: completionTokens },
  };
}

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { GoogleGenerativeAI } from '@google/generative-ai';
import type { ReviewFixPlan, RegenOp } from '@/types/generation';
import { generateJSON } from '@/lib/ai/gemini';

const REVIEWER_SYSTEM_PROMPT = `You are a cross-document reviewer for ComplianceOS, an AI-powered GRC & compliance platform.

Your job is to review a fully assembled document and identify cross-section issues that need fixing.

Check for:
1. INCONSISTENCIES: Facts, figures, or claims that contradict each other across sections
2. REDUNDANCY: Significant content overlap or repetition between sections
3. GAPS: Missing transitions, undefined terms referenced, or logical gaps
4. FLOW: Whether the document reads coherently from start to finish
5. STYLE: Inconsistent tone, formality, or voice across sections
6. COMPLETENESS: Whether the original intent and scope are fully covered

For each issue found, provide:
- The section ID that needs to be regenerated
- A specific instruction for the rewrite
- The reason for the fix
- A priority level (high/medium/low)

Output JSON matching the schema provided.`;

/** Shape of the LLM review response. */
interface ReviewResponse {
  fixes: Array<{
    sectionId: string;
    instruction: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  summary: string;
}

/**
 * Compiles the full document content, sends it to the LLM for cross-document review,
 * and returns a ReviewFixPlan describing which sections need regeneration and why.
 */
export async function reviewDocument(
  supabase: SupabaseClient<Database>,
  documentId: string,
  geminiClient: GoogleGenerativeAI
): Promise<ReviewFixPlan> {
  // 1. Fetch the document metadata
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('title, doc_type, description, global_prompt')
    .eq('id', documentId)
    .single();

  if (docError || !doc) {
    throw new Error(`Failed to fetch document ${documentId}: ${docError?.message}`);
  }

  // 2. Fetch all sections in order
  const { data: sections, error: sectionsError } = await supabase
    .from('document_sections')
    .select('id, title, depth, order_index, active_version_id, chapter_id')
    .eq('document_id', documentId)
    .order('order_index', { ascending: true });

  if (sectionsError || !sections || sections.length === 0) {
    return { fixes: [], summary: 'No sections found to review.' };
  }

  // 3. Fetch all active versions to get content
  const activeVersionIds = sections
    .map((s) => s.active_version_id)
    .filter((id): id is string => id !== null);

  if (activeVersionIds.length === 0) {
    return { fixes: [], summary: 'No completed sections found to review.' };
  }

  const { data: versions } = await supabase
    .from('section_versions')
    .select('id, section_id, content')
    .in('id', activeVersionIds);

  const contentMap = new Map<string, string>();
  for (const v of versions ?? []) {
    contentMap.set(v.section_id, v.content);
  }

  // 4. Fetch DSO for context
  const { data: dso } = await supabase
    .from('document_state_objects')
    .select('glossary, entities, style_profile, chapter_intent_cards')
    .eq('document_id', documentId)
    .single();

  // 5. Fetch document facts
  const { data: facts } = await supabase
    .from('document_facts')
    .select('key, value')
    .eq('document_id', documentId);

  // 6. Compile the full document text
  const compiledSections: string[] = [];
  const sectionIndex: Array<{ id: string; title: string }> = [];

  for (const section of sections) {
    const content = contentMap.get(section.id);
    if (!content) continue;

    const depthPrefix = '#'.repeat(Math.min(section.depth + 1, 6));
    compiledSections.push(`${depthPrefix} ${section.title}\n<!-- section_id: ${section.id} -->\n${content}`);
    sectionIndex.push({ id: section.id, title: section.title });
  }

  const fullDocument = compiledSections.join('\n\n---\n\n');

  // 7. Build the review prompt
  const prompt = buildReviewPrompt({
    title: doc.title,
    docType: doc.doc_type,
    description: doc.description ?? '',
    globalPrompt: doc.global_prompt ?? '',
    fullDocument,
    sectionIndex,
    facts: (facts ?? []).map((f) => ({ key: f.key, value: f.value })),
    glossary: (dso?.glossary as unknown as Record<string, string>) ?? {},
    styleProfile: dso?.style_profile
      ? JSON.stringify(dso.style_profile)
      : 'Not established',
  });

  // 8. Call Gemini for the review
  const { data: review } = await generateJSON<ReviewResponse>(prompt, {
    systemInstruction: REVIEWER_SYSTEM_PROMPT,
    maxOutputTokens: 8192,
    temperature: 0.2,
  });

  // 9. Validate that section IDs in fixes actually exist
  const validSectionIds = new Set(sections.map((s) => s.id));
  const validFixes: RegenOp[] = review.fixes
    .filter((fix) => validSectionIds.has(fix.sectionId))
    .map((fix) => ({
      sectionId: fix.sectionId,
      instruction: fix.instruction,
      reason: fix.reason,
      priority: fix.priority,
    }));

  // Sort by priority: high first, then medium, then low
  const priorityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
  validFixes.sort((a, b) => (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2));

  return {
    fixes: validFixes,
    summary: review.summary,
  };
}

/**
 * Assembles the review prompt with the full document and metadata.
 */
function buildReviewPrompt({
  title,
  docType,
  description,
  globalPrompt,
  fullDocument,
  sectionIndex,
  facts,
  glossary,
  styleProfile,
}: {
  title: string;
  docType: string;
  description: string;
  globalPrompt: string;
  fullDocument: string;
  sectionIndex: Array<{ id: string; title: string }>;
  facts: Array<{ key: string; value: string }>;
  glossary: Record<string, string>;
  styleProfile: string;
}): string {
  const parts = [
    `## Document Review Request`,
    `Title: ${title}`,
    `Type: ${docType}`,
    description && `Description: ${description}`,
    globalPrompt && `Global Instructions: ${globalPrompt}`,
    `\n### Section Index`,
    sectionIndex.map((s) => `- ${s.id}: ${s.title}`).join('\n'),
    facts.length > 0 && `\n### Established Facts\n${facts.map((f) => `- ${f.key}: ${f.value}`).join('\n')}`,
    Object.keys(glossary).length > 0 &&
      `\n### Glossary\n${Object.entries(glossary).map(([k, v]) => `- **${k}**: ${v}`).join('\n')}`,
    `\n### Style Profile\n${styleProfile}`,
    `\n---\n\n## Full Document\n\n${fullDocument}`,
    `\n---\n\nReview the document above. For each issue found, output a fix plan as JSON:
{
  "fixes": [{
    "sectionId": "uuid of the section",
    "instruction": "specific rewrite instruction",
    "reason": "why this fix is needed",
    "priority": "high|medium|low"
  }],
  "summary": "overall assessment of document quality"
}`,
  ].filter(Boolean);

  return parts.join('\n');
}

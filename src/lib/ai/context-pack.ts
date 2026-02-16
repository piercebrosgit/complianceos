import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type {
  ContextPack,
  GlobalContext,
  ChapterContext,
  ChapterIntentCard,
  LocalContext,
  DSOSummary,
  SectionContract,
  SectionSkeleton,
  EntityMap,
  CrossRef,
  StyleProfile,
} from '@/types/generation';

/**
 * Assembles a ContextPack for a single section, gathering all data needed
 * for the drafter and validator to do their work.
 */
export async function assembleContextPack(
  supabase: SupabaseClient<Database>,
  documentId: string,
  sectionId: string,
  chapterId: string | null,
  previousSectionIds: string[]
): Promise<ContextPack> {
  const [globalCtx, chapterCtx, localCtx, dso] = await Promise.all([
    fetchGlobalContext(supabase, documentId),
    fetchChapterContext(supabase, documentId, chapterId),
    fetchLocalContext(supabase, sectionId, previousSectionIds),
    fetchDSO(supabase, documentId),
  ]);

  return {
    global: globalCtx,
    chapter: chapterCtx,
    local: localCtx,
    dso,
  };
}

/**
 * Fetches document-wide facts, glossary from the DSO, and the global prompt.
 */
async function fetchGlobalContext(
  supabase: SupabaseClient<Database>,
  documentId: string
): Promise<GlobalContext> {
  const [docResult, factsResult, dsoResult] = await Promise.all([
    supabase.from('documents').select('global_prompt').eq('id', documentId).single(),
    supabase
      .from('document_facts')
      .select('key, value, data_type, expose_value_to_model')
      .eq('document_id', documentId)
      .order('created_at', { ascending: true }),
    supabase
      .from('document_state_objects')
      .select('glossary')
      .eq('document_id', documentId)
      .single(),
  ]);

  if (docResult.error) {
    throw new Error(`Failed to fetch document: ${docResult.error.message}`);
  }

  const facts = (factsResult.data ?? [])
    .filter((f) => f.expose_value_to_model)
    .map((f) => ({ key: f.key, value: f.value, data_type: f.data_type }));

  const glossary = (dsoResult.data?.glossary as unknown as Record<string, string>) ?? {};

  return {
    facts,
    glossary,
    globalPrompt: docResult.data.global_prompt ?? '',
  };
}

/**
 * Fetches the chapter intent card for the given chapter.
 * If chapterId is null, returns a default empty intent card.
 */
async function fetchChapterContext(
  supabase: SupabaseClient<Database>,
  documentId: string,
  chapterId: string | null
): Promise<ChapterContext> {
  const defaultCard: ChapterIntentCard = {
    chapterId: '',
    title: 'Document',
    purpose: '',
    themes: [],
    keyPoints: [],
  };

  if (!chapterId) {
    return { intentCard: defaultCard };
  }

  // Chapter intent cards are stored in the DSO
  const { data: dso, error } = await supabase
    .from('document_state_objects')
    .select('chapter_intent_cards')
    .eq('document_id', documentId)
    .single();

  if (error || !dso) {
    return { intentCard: defaultCard };
  }

  const cards = (dso.chapter_intent_cards as unknown as ChapterIntentCard[]) ?? [];
  const card = cards.find((c) => c.chapterId === chapterId);

  return {
    intentCard: card ?? { ...defaultCard, chapterId },
  };
}

/**
 * Fetches the section's own metadata (title, contract, skeleton) and
 * content from previous sections for continuity context.
 */
async function fetchLocalContext(
  supabase: SupabaseClient<Database>,
  sectionId: string,
  previousSectionIds: string[]
): Promise<LocalContext> {
  // Fetch current section metadata
  const { data: section, error: sectionError } = await supabase
    .from('document_sections')
    .select('title, contract, skeleton')
    .eq('id', sectionId)
    .single();

  if (sectionError || !section) {
    throw new Error(`Failed to fetch section ${sectionId}: ${sectionError?.message}`);
  }

  const contract = (section.contract as unknown as SectionContract) ?? {
    purpose: '',
  };

  const skeleton = (section.skeleton as unknown as SectionSkeleton) ?? null;

  // Fetch previous section content for continuity
  const previousSections: Array<{ title: string; content: string }> = [];

  if (previousSectionIds.length > 0) {
    // Fetch in order: get all sections then sort to match the original order
    const { data: prevSections } = await supabase
      .from('document_sections')
      .select('id, title, active_version_id')
      .in('id', previousSectionIds);

    if (prevSections && prevSections.length > 0) {
      const activeVersionIds = prevSections
        .map((s) => s.active_version_id)
        .filter((id): id is string => id !== null);

      let versionMap: Record<string, string> = {};

      if (activeVersionIds.length > 0) {
        const { data: versions } = await supabase
          .from('section_versions')
          .select('id, section_id, content')
          .in('id', activeVersionIds);

        if (versions) {
          versionMap = Object.fromEntries(
            versions.map((v) => [v.section_id, v.content])
          );
        }
      }

      // Maintain the order from previousSectionIds
      for (const id of previousSectionIds) {
        const sec = prevSections.find((s) => s.id === id);
        if (sec && versionMap[sec.id]) {
          previousSections.push({
            title: sec.title,
            content: versionMap[sec.id],
          });
        }
      }
    }
  }

  return {
    sectionTitle: section.title,
    contract,
    skeleton,
    previousSections,
  };
}

/**
 * Fetches the full Document State Object (glossary, entities, cross refs, style).
 */
async function fetchDSO(
  supabase: SupabaseClient<Database>,
  documentId: string
): Promise<DSOSummary> {
  const { data: dso, error } = await supabase
    .from('document_state_objects')
    .select('glossary, entities, cross_references, style_profile')
    .eq('document_id', documentId)
    .single();

  const defaultDso: DSOSummary = {
    glossary: {},
    entities: {},
    crossRefs: [],
    styleFingerprint: {
      tone: 'professional',
      formality: 5,
      technicalLevel: 5,
      voice: 'active',
    },
    chapterSummaries: {},
    topicsCovered: [],
    factUsage: {},
  };

  if (error || !dso) {
    return defaultDso;
  }

  return {
    glossary: (dso.glossary as unknown as Record<string, string>) ?? {},
    entities: (dso.entities as unknown as EntityMap) ?? {},
    crossRefs: (dso.cross_references as unknown as CrossRef[]) ?? [],
    styleFingerprint: (dso.style_profile as unknown as StyleProfile) ?? defaultDso.styleFingerprint,
    chapterSummaries: {},
    topicsCovered: [],
    factUsage: {},
  };
}

/**
 * Assembles context for chapter-level generation.
 * Fetches the full outline, DSO with chapter summaries, allocated facts,
 * and the chapter intent card for a given chapter.
 */
export async function assembleChapterContextPack(
  supabase: SupabaseClient<Database>,
  documentId: string,
  chapterOrder: number,
  sectionIds: string[]
): Promise<{
  globalPrompt: string;
  docType: string;
  docTitle: string;
  fullOutline: Array<{ title: string; depth: number; order: number; purpose: string }>;
  intentCard: ChapterIntentCard;
  sectionsToWrite: Array<{ title: string; depth: number; contract: SectionContract }>;
  allocatedFacts: Array<{ key: string; value: string }>;
  previousChapterSummaries: Array<{ title: string; summary: string }>;
  topicsCovered: string[];
  glossary: Record<string, string>;
  entities: Record<string, { type: string }>;
  styleProfile: {
    tone: string;
    formality: number;
    technicalLevel: number;
    voice: string;
  };
}> {
  // Fetch document, all sections, facts, and DSO in parallel
  const [docResult, allSectionsResult, factsResult, dsoResult] = await Promise.all([
    supabase
      .from('documents')
      .select('title, doc_type, global_prompt')
      .eq('id', documentId)
      .single(),
    supabase
      .from('document_sections')
      .select('id, title, depth, order_index, contract')
      .eq('document_id', documentId)
      .order('order_index'),
    supabase
      .from('document_facts')
      .select('key, value')
      .eq('document_id', documentId),
    supabase
      .from('document_state_objects')
      .select('glossary, entities, style_profile, chapter_intent_cards, chapter_summaries, topics_covered, fact_usage, fact_assignments')
      .eq('document_id', documentId)
      .single(),
  ]);

  if (docResult.error || !docResult.data) {
    throw new Error(`Failed to fetch document: ${docResult.error?.message}`);
  }

  const allSections = allSectionsResult.data ?? [];
  const allFacts = factsResult.data ?? [];

  // Build full outline
  const fullOutline = allSections.map((s) => {
    const contract = (s.contract as unknown as SectionContract) ?? { purpose: '' };
    return {
      title: s.title,
      depth: s.depth,
      order: s.order_index,
      purpose: contract.purpose ?? '',
    };
  });

  // Get sections to write (the ones in this chapter)
  const chapterSections = allSections.filter((s) => sectionIds.includes(s.id));
  const sectionsToWrite = chapterSections.map((s) => {
    const contract = (s.contract as unknown as SectionContract) ?? {
      purpose: 'Write relevant content for this section',
    };
    return {
      title: s.title,
      depth: s.depth,
      contract,
    };
  });

  // Get DSO data
  const dsoData = dsoResult.data;
  const glossary = (dsoData?.glossary as unknown as Record<string, string>) ?? {};
  const entities = (dsoData?.entities as unknown as Record<string, { type: string }>) ?? {};
  const styleProfile = (dsoData?.style_profile as unknown as {
    tone: string;
    formality: number;
    technicalLevel: number;
    voice: string;
  }) ?? {
    tone: 'professional',
    formality: 5,
    technicalLevel: 5,
    voice: 'active',
  };

  // Get chapter intent card
  const cards = (dsoData?.chapter_intent_cards as unknown as ChapterIntentCard[]) ?? [];
  const intentCard = cards.find((c) => c.chapterId === `chapter-${chapterOrder}`) ?? {
    chapterId: `chapter-${chapterOrder}`,
    title: chapterSections[0]?.title ?? 'Chapter',
    purpose: '',
    themes: [],
    keyPoints: [],
  };

  // Get previous chapter summaries
  const chapterSummaries = (dsoData?.chapter_summaries as unknown as Record<number, string>) ?? {};
  const previousChapterSummaries: Array<{ title: string; summary: string }> = [];
  // Find depth-0 sections that come before this chapter
  const depth0Sections = allSections.filter((s) => s.depth === 0);
  for (let i = 0; i < depth0Sections.length; i++) {
    const sec = depth0Sections[i];
    if (sectionIds.includes(sec.id)) break; // Stop when we reach current chapter
    if (chapterSummaries[i]) {
      previousChapterSummaries.push({
        title: sec.title,
        summary: chapterSummaries[i],
      });
    }
  }

  const topicsCovered = (dsoData?.topics_covered as unknown as string[]) ?? [];

  // Get allocated facts for this chapter
  const factAssignments = (dsoData?.fact_assignments as unknown as Record<number, string[]>) ?? {};
  const allocatedFactKeys = new Set<string>();
  for (const section of chapterSections) {
    const keys = factAssignments[section.order_index] ?? [];
    for (const key of keys) {
      allocatedFactKeys.add(key);
    }
  }

  // If no specific fact assignments, include all facts
  const allocatedFacts =
    allocatedFactKeys.size > 0
      ? allFacts.filter((f) => allocatedFactKeys.has(f.key))
      : allFacts;

  return {
    globalPrompt: docResult.data.global_prompt ?? '',
    docType: docResult.data.doc_type ?? '',
    docTitle: docResult.data.title ?? 'Untitled',
    fullOutline,
    intentCard,
    sectionsToWrite,
    allocatedFacts,
    previousChapterSummaries,
    topicsCovered,
    glossary,
    entities,
    styleProfile,
  };
}

/**
 * Resolves the IDs of sections that come before the given section
 * in document order. Useful for building the previousSectionIds list.
 */
export async function getPreviousSectionIds(
  supabase: SupabaseClient<Database>,
  documentId: string,
  currentOrderIndex: number,
  limit: number = 3
): Promise<string[]> {
  const { data, error } = await supabase
    .from('document_sections')
    .select('id')
    .eq('document_id', documentId)
    .lt('order_index', currentOrderIndex)
    .order('order_index', { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  // Return in ascending order (oldest first)
  return data.map((s) => s.id).reverse();
}

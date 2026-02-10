import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type {
  ContextPack,
  GlobalContext,
  ChapterContext,
  ChapterIntentCard,
  LocalContext,
  ResearchContext,
  ResearchResult,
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
  previousSectionIds: string[],
  research: ResearchContext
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
    research,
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

  if (error || !dso) {
    return {
      glossary: {},
      entities: {},
      crossRefs: [],
      styleFingerprint: {
        tone: 'professional',
        formality: 5,
        technicalLevel: 5,
        voice: 'active',
      },
    };
  }

  return {
    glossary: (dso.glossary as unknown as Record<string, string>) ?? {},
    entities: (dso.entities as unknown as EntityMap) ?? {},
    crossRefs: (dso.cross_references as unknown as CrossRef[]) ?? [],
    styleFingerprint: (dso.style_profile as unknown as StyleProfile) ?? {
      tone: 'professional',
      formality: 5,
      technicalLevel: 5,
      voice: 'active',
    },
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

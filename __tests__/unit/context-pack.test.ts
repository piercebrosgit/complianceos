import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  assembleContextPack,
  assembleChapterContextPack,
  getPreviousSectionIds,
} from '@/lib/ai/context-pack';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Creates a thenable chain that resolves with `result`.
 * Every method on the chain returns the chain itself, except that the chain
 * is also a PromiseLike so `await chain` resolves to `result`.
 */
function mockChain(result: { data?: unknown; error?: unknown } = {}) {
  const resolved = { data: result.data ?? null, error: result.error ?? null };
  const chain: Record<string, any> = {};

  // Make the chain itself thenable so `await supabase.from(...).select(...)...` works
  (chain as any).then = (resolve: any, reject?: any) =>
    Promise.resolve(resolved).then(resolve, reject);

  const methods = [
    'select', 'insert', 'update', 'delete', 'upsert',
    'eq', 'neq', 'gt', 'lt', 'gte', 'lte',
    'in', 'or', 'not', 'is',
    'order', 'limit', 'range',
    'single', 'maybeSingle',
  ];

  for (const method of methods) {
    chain[method] = vi.fn().mockReturnValue(chain);
  }

  return chain;
}

/**
 * Creates a mock SupabaseClient whose `.from()` returns the chains passed in
 * (one per call, using `mockReturnValueOnce`).  Any calls beyond the supplied
 * list will fall through to a default empty chain.
 */
function buildSupabase(...chains: ReturnType<typeof mockChain>[]) {
  const fromFn = vi.fn();
  for (const c of chains) {
    fromFn.mockReturnValueOnce(c);
  }
  // Fallback for unexpected calls
  fromFn.mockReturnValue(mockChain());
  return { from: fromFn } as unknown as SupabaseClient<any>;
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const DOC_ID = 'doc-1';
const SEC_ID = 'sec-1';
const CHAPTER_ID = 'chap-1';

function makeDocChain(overrides?: Partial<{ global_prompt: string }>) {
  return mockChain({
    data: { global_prompt: overrides?.global_prompt ?? 'Write clearly.', ...overrides },
  });
}

function makeFactsChain(
  facts: Array<{ key: string; value: string; data_type: string; expose_value_to_model: boolean }> = []
) {
  return mockChain({ data: facts });
}

function makeDsoGlossaryChain(glossary: Record<string, string> = {}) {
  return mockChain({ data: { glossary } });
}

function makeDsoFullChain(overrides: Record<string, unknown> = {}) {
  return mockChain({
    data: {
      glossary: { AI: 'Artificial Intelligence' },
      entities: { Alice: { type: 'person' } },
      cross_references: [{ fromSection: 'a', toSection: 'b', reference: 'see also' }],
      style_profile: { tone: 'casual', formality: 3, technicalLevel: 7, voice: 'passive' },
      ...overrides,
    },
  });
}

function makeSectionChain(section: Record<string, unknown> = {}) {
  return mockChain({
    data: {
      title: 'Section One',
      contract: { purpose: 'Explain topic' },
      skeleton: { headings: ['Intro', 'Body'] },
      ...section,
    },
  });
}

function makePrevSectionsChain(sections: Array<Record<string, unknown>> = []) {
  return mockChain({ data: sections });
}

function makeVersionsChain(versions: Array<Record<string, unknown>> = []) {
  return mockChain({ data: versions });
}

// ---------------------------------------------------------------------------
// assembleContextPack
// ---------------------------------------------------------------------------

describe('assembleContextPack', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a ContextPack with global, chapter, local, dso fields', async () => {
    // assembleContextPack fires 4 helpers in Promise.all.
    // fetchGlobalContext:  3 from() calls: documents, document_facts, document_state_objects
    // fetchChapterContext: chapterId is null -> 0 from() calls
    // fetchLocalContext:   1 from() call: document_sections (no prev ids)
    // fetchDSO:           1 from() call: document_state_objects
    const supabase = buildSupabase(
      // fetchGlobalContext
      makeDocChain(),                                               // documents
      makeFactsChain([{ key: 'k', value: 'v', data_type: 'string', expose_value_to_model: true }]), // document_facts
      makeDsoGlossaryChain({ term: 'def' }),                        // document_state_objects (glossary)
      // fetchChapterContext: chapterId=null -> no queries
      // fetchLocalContext
      makeSectionChain(),                                           // document_sections (current section)
      // fetchDSO
      makeDsoFullChain(),                                           // document_state_objects (full)
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, null, []);

    expect(pack).toHaveProperty('global');
    expect(pack).toHaveProperty('chapter');
    expect(pack).toHaveProperty('local');
    expect(pack).toHaveProperty('dso');
    expect(pack.global.globalPrompt).toBe('Write clearly.');
    expect(pack.global.glossary).toEqual({ term: 'def' });
    expect(pack.local.sectionTitle).toBe('Section One');
  });

  it('filters facts by expose_value_to_model', async () => {
    const facts = [
      { key: 'visible', value: 'yes', data_type: 'string', expose_value_to_model: true },
      { key: 'hidden', value: 'no', data_type: 'string', expose_value_to_model: false },
      { key: 'also_visible', value: 'yes2', data_type: 'number', expose_value_to_model: true },
    ];

    const supabase = buildSupabase(
      makeDocChain(),
      makeFactsChain(facts),
      makeDsoGlossaryChain(),
      makeSectionChain(),
      makeDsoFullChain(),
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, null, []);

    expect(pack.global.facts).toHaveLength(2);
    expect(pack.global.facts.map((f) => f.key)).toEqual(['visible', 'also_visible']);
  });

  it('returns default chapter card when chapterId is null', async () => {
    const supabase = buildSupabase(
      makeDocChain(),
      makeFactsChain(),
      makeDsoGlossaryChain(),
      makeSectionChain(),
      makeDsoFullChain(),
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, null, []);

    expect(pack.chapter.intentCard.chapterId).toBe('');
    expect(pack.chapter.intentCard.title).toBe('Document');
    expect(pack.chapter.intentCard.themes).toEqual([]);
  });

  it('finds matching chapter intent card from DSO', async () => {
    const intentCards = [
      { chapterId: 'chap-1', title: 'My Chapter', purpose: 'Core', themes: ['t1'], keyPoints: ['kp1'] },
      { chapterId: 'chap-2', title: 'Other', purpose: '', themes: [], keyPoints: [] },
    ];

    // When chapterId is provided, fetchChapterContext calls from() once
    // So total from() calls: 3 (global) + 1 (chapter) + 1 (local) + 1 (dso) = 6
    const supabase = buildSupabase(
      makeDocChain(),
      makeFactsChain(),
      makeDsoGlossaryChain(),
      mockChain({ data: { chapter_intent_cards: intentCards } }), // fetchChapterContext DSO query
      makeSectionChain(),
      makeDsoFullChain(),
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, CHAPTER_ID, []);

    expect(pack.chapter.intentCard.chapterId).toBe('chap-1');
    expect(pack.chapter.intentCard.title).toBe('My Chapter');
    expect(pack.chapter.intentCard.purpose).toBe('Core');
  });

  it('fetches previous sections content in order', async () => {
    const prevIds = ['prev-1', 'prev-2'];
    const prevSections = [
      { id: 'prev-1', title: 'First', active_version_id: 'v-1' },
      { id: 'prev-2', title: 'Second', active_version_id: 'v-2' },
    ];
    const versions = [
      { id: 'v-1', section_id: 'prev-1', content: 'Content of first' },
      { id: 'v-2', section_id: 'prev-2', content: 'Content of second' },
    ];

    // from() call order:
    //   Synchronous burst (before any awaits):
    //     0: fetchGlobalContext -> documents
    //     1: fetchGlobalContext -> document_facts
    //     2: fetchGlobalContext -> document_state_objects (glossary)
    //     3: fetchLocalContext  -> document_sections (current section)
    //     4: fetchDSO           -> document_state_objects (full)
    //   After awaits resolve, fetchLocalContext resumes:
    //     5: fetchLocalContext  -> document_sections (prev sections)
    //     6: fetchLocalContext  -> section_versions
    const supabase = buildSupabase(
      makeDocChain(),                            // 0: documents
      makeFactsChain(),                          // 1: document_facts
      makeDsoGlossaryChain(),                    // 2: document_state_objects (glossary)
      makeSectionChain(),                        // 3: document_sections (current)
      makeDsoFullChain(),                        // 4: document_state_objects (full DSO)
      makePrevSectionsChain(prevSections),       // 5: document_sections (prev)
      makeVersionsChain(versions),               // 6: section_versions
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, null, prevIds);

    expect(pack.local.previousSections).toHaveLength(2);
    expect(pack.local.previousSections[0].title).toBe('First');
    expect(pack.local.previousSections[0].content).toBe('Content of first');
    expect(pack.local.previousSections[1].title).toBe('Second');
    expect(pack.local.previousSections[1].content).toBe('Content of second');
  });

  it('returns empty previous sections when none provided', async () => {
    const supabase = buildSupabase(
      makeDocChain(),
      makeFactsChain(),
      makeDsoGlossaryChain(),
      makeSectionChain(),
      makeDsoFullChain(),
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, null, []);

    expect(pack.local.previousSections).toEqual([]);
  });

  it('throws on document fetch failure', async () => {
    const errorChain = mockChain({ error: { message: 'Not found' } });

    const supabase = buildSupabase(
      errorChain,                // documents -> error
      makeFactsChain(),
      makeDsoGlossaryChain(),
      makeSectionChain(),
      makeDsoFullChain(),
    );

    await expect(
      assembleContextPack(supabase, DOC_ID, SEC_ID, null, [])
    ).rejects.toThrow('Failed to fetch document: Not found');
  });

  it('throws on section fetch failure', async () => {
    const sectionError = mockChain({ error: { message: 'Section gone' } });

    const supabase = buildSupabase(
      makeDocChain(),
      makeFactsChain(),
      makeDsoGlossaryChain(),
      sectionError,              // fetchLocalContext: current section -> error
      makeDsoFullChain(),
    );

    await expect(
      assembleContextPack(supabase, DOC_ID, SEC_ID, null, [])
    ).rejects.toThrow(/Failed to fetch section/);
  });

  it('returns default DSO when fetch fails', async () => {
    const dsoError = mockChain({ error: { message: 'DSO missing' } });

    const supabase = buildSupabase(
      makeDocChain(),
      makeFactsChain(),
      makeDsoGlossaryChain(),
      makeSectionChain(),
      dsoError,                  // fetchDSO -> error
    );

    const pack = await assembleContextPack(supabase, DOC_ID, SEC_ID, null, []);

    expect(pack.dso.glossary).toEqual({});
    expect(pack.dso.entities).toEqual({});
    expect(pack.dso.crossRefs).toEqual([]);
    expect(pack.dso.styleFingerprint.tone).toBe('professional');
    expect(pack.dso.styleFingerprint.formality).toBe(5);
  });
});

// ---------------------------------------------------------------------------
// getPreviousSectionIds
// ---------------------------------------------------------------------------

describe('getPreviousSectionIds', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns section IDs in ascending order (reversed from DB)', async () => {
    // The DB returns descending order; the function reverses to ascending
    const chain = mockChain({
      data: [{ id: 'sec-3' }, { id: 'sec-2' }, { id: 'sec-1' }],
    });
    const supabase = buildSupabase(chain);

    const ids = await getPreviousSectionIds(supabase, DOC_ID, 5);

    expect(ids).toEqual(['sec-1', 'sec-2', 'sec-3']);
    expect(chain.lt).toHaveBeenCalledWith('order_index', 5);
    expect(chain.order).toHaveBeenCalledWith('order_index', { ascending: false });
    expect(chain.limit).toHaveBeenCalledWith(3); // default limit
  });

  it('respects limit parameter', async () => {
    const chain = mockChain({
      data: [{ id: 'sec-5' }, { id: 'sec-4' }],
    });
    const supabase = buildSupabase(chain);

    const ids = await getPreviousSectionIds(supabase, DOC_ID, 10, 2);

    expect(ids).toEqual(['sec-4', 'sec-5']);
    expect(chain.limit).toHaveBeenCalledWith(2);
  });

  it('returns empty array on error', async () => {
    const chain = mockChain({ error: { message: 'fail' } });
    const supabase = buildSupabase(chain);

    const ids = await getPreviousSectionIds(supabase, DOC_ID, 5);

    expect(ids).toEqual([]);
  });

  it('returns empty array when no previous sections exist', async () => {
    const chain = mockChain({ data: [] });
    const supabase = buildSupabase(chain);

    const ids = await getPreviousSectionIds(supabase, DOC_ID, 0);

    expect(ids).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// assembleChapterContextPack
// ---------------------------------------------------------------------------

describe('assembleChapterContextPack', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const CHAPTER_ORDER = 1;
  const SECTION_IDS = ['sec-a', 'sec-b'];

  function makeDocChainFull(overrides: Record<string, unknown> = {}) {
    return mockChain({
      data: {
        title: 'My Doc',
        doc_type: 'report',
        global_prompt: 'Be concise.',
        ...overrides,
      },
    });
  }

  function makeAllSectionsChain(sections: Array<Record<string, unknown>> = []) {
    return mockChain({ data: sections });
  }

  function makeChapterFactsChain(
    facts: Array<{ key: string; value: string }> = []
  ) {
    return mockChain({ data: facts });
  }

  function makeChapterDsoChain(overrides: Record<string, unknown> = {}) {
    return mockChain({
      data: {
        glossary: { ML: 'Machine Learning' },
        entities: { Bob: { type: 'person' } },
        style_profile: { tone: 'formal', formality: 7, technicalLevel: 8, voice: 'active' },
        chapter_intent_cards: [],
        chapter_summaries: {},
        topics_covered: [],
        fact_usage: {},
        fact_assignments: {},
        ...overrides,
      },
    });
  }

  const defaultSections = [
    { id: 'sec-0', title: 'Intro', depth: 0, order_index: 0, contract: { purpose: 'Introduce' } },
    { id: 'sec-a', title: 'Part A', depth: 1, order_index: 1, contract: { purpose: 'Detail A' } },
    { id: 'sec-b', title: 'Part B', depth: 1, order_index: 2, contract: { purpose: 'Detail B' } },
    { id: 'sec-c', title: 'Conclusion', depth: 0, order_index: 3, contract: { purpose: 'Wrap up' } },
  ];

  it('returns full outline with all sections', async () => {
    // assembleChapterContextPack: 4 from() calls in Promise.all
    // documents, document_sections, document_facts, document_state_objects
    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain([{ key: 'f1', value: 'v1' }]),
      makeChapterDsoChain(),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    expect(result.fullOutline).toHaveLength(4);
    expect(result.fullOutline[0]).toEqual({
      title: 'Intro',
      depth: 0,
      order: 0,
      purpose: 'Introduce',
    });
    expect(result.fullOutline[3]).toEqual({
      title: 'Conclusion',
      depth: 0,
      order: 3,
      purpose: 'Wrap up',
    });
    expect(result.docTitle).toBe('My Doc');
    expect(result.docType).toBe('report');
    expect(result.globalPrompt).toBe('Be concise.');
  });

  it('filters sections to write by chapter sectionIds', async () => {
    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(),
      makeChapterDsoChain(),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    expect(result.sectionsToWrite).toHaveLength(2);
    expect(result.sectionsToWrite[0].title).toBe('Part A');
    expect(result.sectionsToWrite[1].title).toBe('Part B');
    expect(result.sectionsToWrite[0].contract.purpose).toBe('Detail A');
  });

  it('returns allocated facts when fact_assignments exist', async () => {
    const facts = [
      { key: 'fact-a', value: 'alpha' },
      { key: 'fact-b', value: 'beta' },
      { key: 'fact-c', value: 'gamma' },
    ];

    // fact_assignments maps order_index -> array of fact keys
    const dsoOverrides = {
      fact_assignments: {
        1: ['fact-a'],         // sec-a at order_index 1
        2: ['fact-b'],         // sec-b at order_index 2
        // fact-c is not assigned to this chapter
      },
    };

    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(facts),
      makeChapterDsoChain(dsoOverrides),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    expect(result.allocatedFacts).toHaveLength(2);
    const keys = result.allocatedFacts.map((f) => f.key);
    expect(keys).toContain('fact-a');
    expect(keys).toContain('fact-b');
    expect(keys).not.toContain('fact-c');
  });

  it('returns all facts when no fact_assignments', async () => {
    const facts = [
      { key: 'f1', value: 'v1' },
      { key: 'f2', value: 'v2' },
    ];

    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(facts),
      makeChapterDsoChain({ fact_assignments: {} }), // empty assignments
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    // When allocatedFactKeys is empty, all facts are returned
    expect(result.allocatedFacts).toHaveLength(2);
    expect(result.allocatedFacts).toEqual(facts);
  });

  it('includes previous chapter summaries', async () => {
    // depth-0 sections: sec-0 (Intro, order 0), sec-c (Conclusion, order 3)
    // SECTION_IDS includes sec-a, sec-b -> loop stops when it finds sec-a in sectionIds
    // So only Intro (index 0) is a candidate chapter before current.
    const dsoOverrides = {
      chapter_summaries: {
        0: 'The intro covered background material.',
      },
    };

    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(),
      makeChapterDsoChain(dsoOverrides),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    // The loop iterates depth-0 sections, breaks when it hits one in sectionIds.
    // sec-0 is depth 0 and NOT in SECTION_IDS -> included.
    // sec-a is depth 1 so not in depth0Sections iteration.
    // sec-c is depth 0 but loop would break at... let's check: sec-a, sec-b are in sectionIds
    // but depth0 sections are [sec-0, sec-c]. sec-0 is not in sectionIds -> add summary.
    // sec-c IS not in sectionIds either, but comes after the chapter sections in order.
    // Actually the break condition: `sectionIds.includes(sec.id)`. sec-0 not in -> continue,
    // sec-c not in SECTION_IDS -> would also continue, but chapterSummaries[1] is undefined -> skip.
    expect(result.previousChapterSummaries).toHaveLength(1);
    expect(result.previousChapterSummaries[0]).toEqual({
      title: 'Intro',
      summary: 'The intro covered background material.',
    });
  });

  it('throws on document fetch failure', async () => {
    const supabase = buildSupabase(
      mockChain({ error: { message: 'DB down' } }),  // documents -> error
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(),
      makeChapterDsoChain(),
    );

    await expect(
      assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS)
    ).rejects.toThrow('Failed to fetch document: DB down');
  });

  it('returns default style profile when DSO fetch fails', async () => {
    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(),
      mockChain({ error: { message: 'DSO missing' } }), // dso -> error
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    expect(result.styleProfile).toEqual({
      tone: 'professional',
      formality: 5,
      technicalLevel: 5,
      voice: 'active',
    });
    expect(result.glossary).toEqual({});
  });

  it('returns intent card matching chapter order', async () => {
    const cards = [
      { chapterId: 'chapter-1', title: 'Ch 1', purpose: 'Begin', themes: ['a'], keyPoints: ['k'] },
      { chapterId: 'chapter-2', title: 'Ch 2', purpose: 'Mid', themes: [], keyPoints: [] },
    ];

    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(),
      makeChapterDsoChain({ chapter_intent_cards: cards }),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, 1, SECTION_IDS);

    expect(result.intentCard.chapterId).toBe('chapter-1');
    expect(result.intentCard.title).toBe('Ch 1');
    expect(result.intentCard.purpose).toBe('Begin');
  });

  it('returns default intent card when no matching card exists', async () => {
    const supabase = buildSupabase(
      makeDocChainFull(),
      makeAllSectionsChain(defaultSections),
      makeChapterFactsChain(),
      makeChapterDsoChain({ chapter_intent_cards: [] }),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    expect(result.intentCard.chapterId).toBe('chapter-1');
    // Falls back to first chapter section title
    expect(result.intentCard.title).toBe('Part A');
    expect(result.intentCard.purpose).toBe('');
  });

  it('returns empty arrays when allSections result is null', async () => {
    const supabase = buildSupabase(
      makeDocChainFull(),
      mockChain({ data: null }),  // allSections -> null
      makeChapterFactsChain(),
      makeChapterDsoChain(),
    );

    const result = await assembleChapterContextPack(supabase, DOC_ID, CHAPTER_ORDER, SECTION_IDS);

    expect(result.fullOutline).toEqual([]);
    expect(result.sectionsToWrite).toEqual([]);
  });
});

import type { ContextPack } from '@/types/generation';

/**
 * Rough token estimate: ~4 characters per token on average.
 * This is a heuristic -- actual tokenization depends on the model's tokenizer.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Estimates the total token count for an assembled ContextPack.
 */
export function estimateContextPackTokens(pack: ContextPack): number {
  let total = 0;

  // Global context
  total += estimateTokens(pack.global.globalPrompt);
  for (const fact of pack.global.facts) {
    total += estimateTokens(fact.key) + estimateTokens(fact.value) + estimateTokens(fact.data_type);
  }
  for (const [term, def] of Object.entries(pack.global.glossary)) {
    total += estimateTokens(term) + estimateTokens(def);
  }

  // Chapter context
  const card = pack.chapter.intentCard;
  total += estimateTokens(card.title);
  total += estimateTokens(card.purpose);
  for (const theme of card.themes) {
    total += estimateTokens(theme);
  }
  for (const point of card.keyPoints) {
    total += estimateTokens(point);
  }

  // Local context
  total += estimateTokens(pack.local.sectionTitle);
  total += estimateTokens(pack.local.contract.purpose);
  if (pack.local.contract.required_terms) {
    for (const term of pack.local.contract.required_terms) {
      total += estimateTokens(term);
    }
  }
  if (pack.local.contract.tone) {
    total += estimateTokens(pack.local.contract.tone);
  }
  if (pack.local.contract.constraints) {
    for (const c of pack.local.contract.constraints) {
      total += estimateTokens(c);
    }
  }
  if (pack.local.skeleton) {
    total += estimateTokens(JSON.stringify(pack.local.skeleton));
  }
  for (const prev of pack.local.previousSections) {
    total += estimateTokens(prev.title) + estimateTokens(prev.content);
  }

  // Research context
  for (const query of pack.research.queries) {
    total += estimateTokens(query);
  }
  for (const result of pack.research.results) {
    total += estimateTokens(result.title) + estimateTokens(result.content) + estimateTokens(result.url);
  }

  // DSO summary
  for (const [term, def] of Object.entries(pack.dso.glossary)) {
    total += estimateTokens(term) + estimateTokens(def);
  }
  for (const [name, entity] of Object.entries(pack.dso.entities)) {
    total += estimateTokens(name) + estimateTokens(JSON.stringify(entity));
  }
  for (const ref of pack.dso.crossRefs) {
    total += estimateTokens(ref.fromSection) + estimateTokens(ref.toSection) + estimateTokens(ref.reference);
  }
  total += estimateTokens(JSON.stringify(pack.dso.styleFingerprint));

  return total;
}

/**
 * Trims a ContextPack to fit within a token budget.
 *
 * Trimming priority (least important first):
 * 1. Research results (drop lowest-scored first)
 * 2. Previous sections (drop oldest first, keeping most recent)
 * 3. Cross references
 * 4. Entity details
 *
 * Core context (facts, contract, glossary, chapter intent) is never trimmed.
 */
export function trimContextToFit(pack: ContextPack, maxTokens: number): ContextPack {
  let current = estimateContextPackTokens(pack);

  if (current <= maxTokens) {
    return pack;
  }

  // Deep-clone mutable parts
  const trimmed: ContextPack = {
    global: { ...pack.global },
    chapter: { ...pack.chapter },
    local: {
      ...pack.local,
      previousSections: [...pack.local.previousSections],
    },
    research: {
      queries: [...pack.research.queries],
      results: [...pack.research.results],
    },
    dso: {
      ...pack.dso,
      crossRefs: [...pack.dso.crossRefs],
      entities: { ...pack.dso.entities },
    },
  };

  // Phase 1: Trim research results (lowest score first)
  if (trimmed.research.results.length > 0 && current > maxTokens) {
    const sorted = [...trimmed.research.results].sort((a, b) => a.score - b.score);
    while (sorted.length > 0 && current > maxTokens) {
      const removed = sorted.shift()!;
      const removedTokens =
        estimateTokens(removed.title) + estimateTokens(removed.content) + estimateTokens(removed.url);
      current -= removedTokens;
    }
    trimmed.research.results = sorted;
  }

  // Phase 2: Truncate research content if still over budget
  if (current > maxTokens && trimmed.research.results.length > 0) {
    for (let i = 0; i < trimmed.research.results.length && current > maxTokens; i++) {
      const result = trimmed.research.results[i];
      const originalTokens = estimateTokens(result.content);
      const maxContentChars = Math.max(200, Math.floor(result.content.length / 2));
      trimmed.research.results[i] = {
        ...result,
        content: result.content.substring(0, maxContentChars),
      };
      current -= originalTokens - estimateTokens(trimmed.research.results[i].content);
    }
  }

  // Phase 3: Trim previous sections (oldest first, keep most recent)
  if (current > maxTokens && trimmed.local.previousSections.length > 0) {
    while (trimmed.local.previousSections.length > 1 && current > maxTokens) {
      const removed = trimmed.local.previousSections.shift()!;
      current -= estimateTokens(removed.title) + estimateTokens(removed.content);
    }

    // If still over, truncate the remaining previous section content
    if (current > maxTokens && trimmed.local.previousSections.length > 0) {
      const last = trimmed.local.previousSections[0];
      const originalTokens = estimateTokens(last.content);
      const maxChars = Math.max(200, Math.floor(last.content.length / 3));
      trimmed.local.previousSections[0] = {
        ...last,
        content: last.content.substring(0, maxChars),
      };
      current -= originalTokens - estimateTokens(trimmed.local.previousSections[0].content);
    }
  }

  // Phase 4: Trim cross references
  if (current > maxTokens && trimmed.dso.crossRefs.length > 0) {
    while (trimmed.dso.crossRefs.length > 0 && current > maxTokens) {
      const removed = trimmed.dso.crossRefs.pop()!;
      current -=
        estimateTokens(removed.fromSection) +
        estimateTokens(removed.toSection) +
        estimateTokens(removed.reference);
    }
  }

  // Phase 5: Trim entity details (keep names, drop properties)
  if (current > maxTokens) {
    const entityNames = Object.keys(trimmed.dso.entities);
    for (const name of entityNames) {
      if (current <= maxTokens) break;
      const original = trimmed.dso.entities[name];
      const originalTokens = estimateTokens(JSON.stringify(original));
      trimmed.dso.entities[name] = {
        type: original.type,
        properties: {},
        firstOccurrence: original.firstOccurrence,
      };
      current -= originalTokens - estimateTokens(JSON.stringify(trimmed.dso.entities[name]));
    }
  }

  return trimmed;
}

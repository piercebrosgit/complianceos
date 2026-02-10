import type { ResearchResult } from '@/types/generation';

interface SynthesizedResearch {
  summary: string;
  keyFacts: string[];
  citations: Array<{
    claim: string;
    source: string;
    url: string;
    reliability: number;
  }>;
}

export function synthesizeResearch(
  results: ResearchResult[],
  sectionTitle: string
): SynthesizedResearch {
  if (results.length === 0) {
    return { summary: '', keyFacts: [], citations: [] };
  }

  // Build a summary from top results
  const topResults = results.slice(0, 5);
  const summaryParts = topResults.map(
    (r) => `[${r.title}] (${r.domain}, reliability: ${Math.round(r.reliability * 100)}%): ${truncate(r.content, 300)}`
  );
  const summary = `Research for "${sectionTitle}":\n${summaryParts.join('\n\n')}`;

  // Extract key facts (sentences containing key information)
  const keyFacts = extractKeyFacts(topResults);

  // Build citations
  const citations = topResults.map((r) => ({
    claim: truncate(r.content, 200),
    source: r.title,
    url: r.url,
    reliability: r.reliability,
  }));

  return { summary, keyFacts, citations };
}

function extractKeyFacts(results: ResearchResult[]): string[] {
  const facts: string[] = [];
  const seen = new Set<string>();

  for (const result of results) {
    // Split into sentences and pick informative ones
    const sentences = result.content
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 30 && s.length < 300);

    for (const sentence of sentences) {
      // Skip if too similar to existing facts
      const normalized = sentence.toLowerCase().slice(0, 50);
      if (seen.has(normalized)) continue;

      // Prefer sentences with numbers, dates, or proper nouns
      if (
        /\d/.test(sentence) ||
        /\b(according|found|study|research|report|data|percent|million|billion)\b/i.test(sentence)
      ) {
        facts.push(sentence);
        seen.add(normalized);
        if (facts.length >= 10) break;
      }
    }
    if (facts.length >= 10) break;
  }

  return facts;
}

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 3) + '...';
}

export function formatResearchForPrompt(
  results: ResearchResult[]
): string {
  if (results.length === 0) return 'No research results available.';

  return results
    .map(
      (r, i) =>
        `[Source ${i + 1}] ${r.title}\nDomain: ${r.domain} | Reliability: ${Math.round(r.reliability * 100)}%\n${truncate(r.content, 500)}\nURL: ${r.url}`
    )
    .join('\n\n---\n\n');
}

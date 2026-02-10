import type { SupabaseClient } from '@supabase/supabase-js';
import { searchTavily } from './tavily';
import { scoreSources } from './source-scorer';
import type { ResearchResult } from '@/types/generation';

interface WebSearchOptions {
  maxResults?: number;
  includeTrustedOnly?: boolean;
}

export async function webSearch(
  supabase: SupabaseClient,
  orgId: string,
  query: string,
  tavilyApiKey: string,
  options: WebSearchOptions = {}
): Promise<ResearchResult[]> {
  const { maxResults = 5 } = options;

  // Get trusted source domains for filtering
  const { data: trustedSources } = await supabase
    .from('trusted_sources')
    .select('domain')
    .or(`org_id.eq.${orgId},is_system.eq.true`);

  const trustedDomains = (trustedSources ?? []).map((s) => s.domain);

  // Search via Tavily
  const tavilyResponse = await searchTavily(query, {
    apiKey: tavilyApiKey,
    maxResults: maxResults * 2, // fetch more, then filter
    includeDomains: options.includeTrustedOnly ? trustedDomains : undefined,
  });

  const tavilyResults = tavilyResponse.results;

  // Extract domains and score them
  const domains = tavilyResults.map((r) => extractDomain(r.url));
  const scores = await scoreSources(supabase, orgId, domains);

  // Map to ResearchResult with reliability scores
  const results: ResearchResult[] = tavilyResults.map((r) => {
    const domain = extractDomain(r.url);
    const sourceScore = scores.get(domain);
    return {
      url: r.url,
      title: r.title,
      content: r.content,
      score: r.score,
      domain,
      reliability: sourceScore?.reliability ?? 0.5,
    };
  });

  // Sort by combined relevance + reliability
  results.sort(
    (a, b) => b.score * 0.6 + b.reliability * 0.4 - (a.score * 0.6 + a.reliability * 0.4)
  );

  return results.slice(0, maxResults);
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function formulateSearchQueries(
  sectionTitle: string,
  purpose: string,
  requiredTerms: string[] = []
): string[] {
  const queries: string[] = [];

  // Main query from section purpose
  queries.push(`${sectionTitle}: ${purpose}`);

  // Additional queries for required terms if there are enough
  if (requiredTerms.length > 0) {
    const termChunks = chunkArray(requiredTerms, 3);
    for (const chunk of termChunks.slice(0, 2)) {
      queries.push(`${sectionTitle} ${chunk.join(' ')}`);
    }
  }

  return queries;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  raw_content?: string;
}

export interface TavilySearchResponse {
  query: string;
  results: TavilySearchResult[];
  answer?: string;
}

export async function searchTavily(
  query: string,
  options?: {
    apiKey?: string;
    maxResults?: number;
    searchDepth?: 'basic' | 'advanced';
    includeDomains?: string[];
    excludeDomains?: string[];
  }
): Promise<TavilySearchResponse> {
  const apiKey = options?.apiKey || process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error('TAVILY_API_KEY is not set');

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: options?.maxResults ?? 5,
      search_depth: options?.searchDepth ?? 'basic',
      include_domains: options?.includeDomains,
      exclude_domains: options?.excludeDomains,
      include_answer: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Tavily API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export function formulateSearchQueries(contract: {
  purpose: string;
  required_terms?: string[];
}): string[] {
  const queries: string[] = [];

  // Primary query from purpose
  queries.push(contract.purpose);

  // Additional queries from required terms
  if (contract.required_terms) {
    for (let i = 0; i < contract.required_terms.length; i += 3) {
      const termGroup = contract.required_terms.slice(i, i + 3).join(' ');
      queries.push(termGroup);
    }
  }

  return queries.slice(0, 3); // Max 3 queries per section
}

export function scoreReliability(
  url: string,
  trustedDomains: Array<{ domain: string; reliability_score: number }>
): number {
  try {
    const hostname = new URL(url).hostname;
    for (const trusted of trustedDomains) {
      if (hostname === trusted.domain || hostname.endsWith(`.${trusted.domain}`)) {
        return trusted.reliability_score;
      }
    }
  } catch {
    // Invalid URL
  }
  return 0.5; // Default score for unknown domains
}

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  published_date: string | null;
}

export interface TavilySearchResponse {
  query: string;
  results: TavilySearchResult[];
}

export interface TavilySearchOptions {
  apiKey?: string;
  maxResults?: number;
  searchDepth?: 'basic' | 'advanced';
  includeDomains?: string[];
  excludeDomains?: string[];
}

export async function tavilySearch(
  query: string,
  options?: TavilySearchOptions
): Promise<TavilySearchResponse> {
  const apiKey = options?.apiKey || process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error('TAVILY_API_KEY is not set');

  const body: Record<string, unknown> = {
    api_key: apiKey,
    query,
    max_results: options?.maxResults ?? 5,
    search_depth: options?.searchDepth ?? 'basic',
  };

  if (options?.includeDomains?.length) {
    body.include_domains = options.includeDomains;
  }
  if (options?.excludeDomains?.length) {
    body.exclude_domains = options.excludeDomains;
  }

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new Error(`Tavily API error (${response.status}): ${text}`);
  }

  const data = await response.json();

  return {
    query: data.query ?? query,
    results: (data.results ?? []).map((r: Record<string, unknown>) => ({
      title: r.title ?? '',
      url: r.url ?? '',
      content: r.content ?? '',
      score: r.score ?? 0,
      published_date: r.published_date ?? null,
    })),
  };
}

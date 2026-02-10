import type { SupabaseClient } from '@supabase/supabase-js';

interface SourceScore {
  domain: string;
  reliability: number;
  isTrusted: boolean;
  category: string | null;
}

export async function scoreSource(
  supabase: SupabaseClient,
  orgId: string,
  domain: string
): Promise<SourceScore> {
  // Check trusted sources table
  const { data: trusted } = await supabase
    .from('trusted_sources')
    .select('*')
    .eq('domain', domain)
    .or(`org_id.eq.${orgId},is_system.eq.true`)
    .limit(1)
    .single();

  if (trusted) {
    return {
      domain,
      reliability: trusted.reliability_score,
      isTrusted: true,
      category: trusted.category,
    };
  }

  // Heuristic scoring for unknown domains
  const score = scoreDomainHeuristic(domain);
  return {
    domain,
    reliability: score,
    isTrusted: false,
    category: null,
  };
}

function scoreDomainHeuristic(domain: string): number {
  const d = domain.toLowerCase();

  // Government domains
  if (d.endsWith('.gov') || d.endsWith('.gov.uk') || d.endsWith('.gov.au')) return 0.9;

  // Educational domains
  if (d.endsWith('.edu') || d.endsWith('.ac.uk')) return 0.85;

  // Major org domains
  if (d.endsWith('.org') && !d.includes('wiki')) return 0.7;

  // Known high-reliability patterns
  if (d.includes('arxiv.org') || d.includes('scholar.google') || d.includes('pubmed')) return 0.9;
  if (d.includes('reuters.com') || d.includes('apnews.com')) return 0.85;

  // Known lower-reliability patterns
  if (d.includes('reddit.com') || d.includes('quora.com')) return 0.3;
  if (d.includes('medium.com') || d.includes('blog')) return 0.4;

  // Default for unknown
  return 0.5;
}

export async function scoreSources(
  supabase: SupabaseClient,
  orgId: string,
  domains: string[]
): Promise<Map<string, SourceScore>> {
  const results = new Map<string, SourceScore>();
  const unique = [...new Set(domains)];

  // Batch fetch trusted sources
  const { data: trustedList } = await supabase
    .from('trusted_sources')
    .select('*')
    .in('domain', unique)
    .or(`org_id.eq.${orgId},is_system.eq.true`);

  const trustedMap = new Map(
    (trustedList ?? []).map((t) => [t.domain, t])
  );

  for (const domain of unique) {
    const trusted = trustedMap.get(domain);
    if (trusted) {
      results.set(domain, {
        domain,
        reliability: trusted.reliability_score,
        isTrusted: true,
        category: trusted.category,
      });
    } else {
      results.set(domain, {
        domain,
        reliability: scoreDomainHeuristic(domain),
        isTrusted: false,
        category: null,
      });
    }
  }

  return results;
}

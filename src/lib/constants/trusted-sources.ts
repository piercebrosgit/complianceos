export interface TrustedSource {
  category: string;
  domain: string;
  name: string;
  reliability_score: number;
}

export const DEFAULT_TRUSTED_SOURCES: TrustedSource[] = [
  // Government
  { category: 'government', domain: '.gov', name: 'US Government', reliability_score: 0.95 },
  { category: 'government', domain: '.gov.uk', name: 'UK Government', reliability_score: 0.95 },
  { category: 'government', domain: 'europa.eu', name: 'European Union', reliability_score: 0.93 },

  // Academic
  { category: 'academic', domain: 'arxiv.org', name: 'arXiv', reliability_score: 0.90 },
  { category: 'academic', domain: 'scholar.google.com', name: 'Google Scholar', reliability_score: 0.90 },
  { category: 'academic', domain: 'pubmed.ncbi.nlm.nih.gov', name: 'PubMed', reliability_score: 0.93 },
  { category: 'academic', domain: 'jstor.org', name: 'JSTOR', reliability_score: 0.92 },
  { category: 'academic', domain: 'ieee.org', name: 'IEEE', reliability_score: 0.92 },
  { category: 'academic', domain: 'nature.com', name: 'Nature', reliability_score: 0.94 },

  // News
  { category: 'news', domain: 'reuters.com', name: 'Reuters', reliability_score: 0.90 },
  { category: 'news', domain: 'apnews.com', name: 'Associated Press', reliability_score: 0.90 },
  { category: 'news', domain: 'bbc.com', name: 'BBC', reliability_score: 0.88 },

  // Reference
  { category: 'reference', domain: 'wikipedia.org', name: 'Wikipedia', reliability_score: 0.70 },
  { category: 'reference', domain: 'britannica.com', name: 'Encyclopaedia Britannica', reliability_score: 0.88 },

  // Technology
  { category: 'tech', domain: 'github.com', name: 'GitHub', reliability_score: 0.85 },
  { category: 'tech', domain: 'stackoverflow.com', name: 'Stack Overflow', reliability_score: 0.80 },
  { category: 'tech', domain: 'developer.mozilla.org', name: 'MDN Web Docs', reliability_score: 0.93 },
  { category: 'tech', domain: 'docs.microsoft.com', name: 'Microsoft Docs', reliability_score: 0.90 },

  // Legal
  { category: 'legal', domain: 'law.cornell.edu', name: 'Cornell Law (LII)', reliability_score: 0.94 },
  { category: 'legal', domain: 'supremecourt.gov', name: 'US Supreme Court', reliability_score: 0.97 },

  // Medical
  { category: 'medical', domain: 'who.int', name: 'World Health Organization', reliability_score: 0.94 },
  { category: 'medical', domain: 'cdc.gov', name: 'CDC', reliability_score: 0.94 },
  { category: 'medical', domain: 'mayoclinic.org', name: 'Mayo Clinic', reliability_score: 0.90 },

  // Financial
  { category: 'financial', domain: 'sec.gov', name: 'SEC', reliability_score: 0.95 },
  { category: 'financial', domain: 'imf.org', name: 'International Monetary Fund', reliability_score: 0.93 },
  { category: 'financial', domain: 'worldbank.org', name: 'World Bank', reliability_score: 0.93 },
] as const;

/** All unique source categories present in DEFAULT_TRUSTED_SOURCES. */
export const SOURCE_CATEGORIES = [
  ...new Set(DEFAULT_TRUSTED_SOURCES.map((s) => s.category)),
] as const;

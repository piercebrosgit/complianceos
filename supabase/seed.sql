-- Seed: Default trusted sources (system-level, no org_id)
insert into trusted_sources (category, domain, name, reliability_score, is_system) values
  ('government', '.gov', 'US Government', 0.95, true),
  ('government', '.gov.uk', 'UK Government', 0.95, true),
  ('academic', 'arxiv.org', 'arXiv', 0.90, true),
  ('academic', 'scholar.google.com', 'Google Scholar', 0.90, true),
  ('academic', 'pubmed.ncbi.nlm.nih.gov', 'PubMed', 0.92, true),
  ('academic', 'jstor.org', 'JSTOR', 0.90, true),
  ('news', 'reuters.com', 'Reuters', 0.90, true),
  ('news', 'apnews.com', 'Associated Press', 0.90, true),
  ('news', 'bbc.com', 'BBC', 0.85, true),
  ('reference', 'wikipedia.org', 'Wikipedia', 0.70, true),
  ('reference', 'britannica.com', 'Encyclopaedia Britannica', 0.85, true),
  ('tech', 'github.com', 'GitHub', 0.85, true),
  ('tech', 'stackoverflow.com', 'Stack Overflow', 0.80, true),
  ('tech', 'developer.mozilla.org', 'MDN Web Docs', 0.90, true),
  ('financial', 'sec.gov', 'SEC', 0.95, true),
  ('financial', 'bloomberg.com', 'Bloomberg', 0.85, true),
  ('legal', 'law.cornell.edu', 'Cornell Law', 0.92, true),
  ('medical', 'nih.gov', 'NIH', 0.95, true),
  ('medical', 'who.int', 'WHO', 0.90, true),
  ('data', 'data.worldbank.org', 'World Bank Data', 0.90, true);

-- Seed: System templates
insert into templates (name, description, doc_type, is_system) values
  ('Standard Business Report', 'A comprehensive business report with executive summary, analysis, and recommendations', 'business_report', true),
  ('Standard PRD', 'Product requirements document with problem statement, goals, user stories, and technical approach', 'prd', true),
  ('Non-Fiction Book', 'Standard non-fiction book structure with front matter, chapters, and back matter', 'book', true),
  ('Legal Contract', 'Standard contract structure with recitals, terms, and signature blocks', 'legal', true),
  ('Academic Research Paper', 'Standard academic paper with abstract, methodology, results, and discussion', 'research', true);

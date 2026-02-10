export interface QAQuestion {
  id: string;
  question: string;
  description: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect';
  options?: string[];
  required: boolean;
  section: string;
}

export const QUESTION_BANKS: Record<string, QAQuestion[]> = {
  business_report: [
    { id: 'audience', question: 'Who is the primary audience?', description: 'E.g., executives, investors, board members, department heads', type: 'text', required: true, section: 'Audience & Purpose' },
    { id: 'purpose', question: 'What is the primary purpose of this report?', description: 'What decision or action should this report support?', type: 'textarea', required: true, section: 'Audience & Purpose' },
    { id: 'scope', question: 'What time period does this report cover?', description: 'E.g., Q1 2026, FY 2025, Jan-Jun 2026', type: 'text', required: true, section: 'Scope' },
    { id: 'industry', question: 'What industry or sector?', description: 'Helps tailor terminology and benchmarks', type: 'text', required: false, section: 'Scope' },
    { id: 'tone', question: 'What tone should the report use?', description: 'Select the most appropriate tone', type: 'select', options: ['Formal & Professional', 'Data-Driven & Analytical', 'Executive Summary Style', 'Consultative & Advisory'], required: true, section: 'Style' },
    { id: 'length', question: 'Approximate target length?', description: 'Select a range', type: 'select', options: ['Short (5-15 pages)', 'Medium (15-50 pages)', 'Long (50-100 pages)', 'Comprehensive (100+ pages)'], required: true, section: 'Style' },
    { id: 'key_metrics', question: 'What are the key metrics or KPIs to focus on?', description: 'List the most important data points', type: 'textarea', required: false, section: 'Content' },
    { id: 'competitors', question: 'Any competitors or comparison points to include?', description: 'Names of competitor companies or products', type: 'textarea', required: false, section: 'Content' },
    { id: 'data_sources', question: 'What data sources should be referenced?', description: 'Internal databases, public data, surveys, etc.', type: 'textarea', required: false, section: 'Content' },
    { id: 'confidentiality', question: 'Are there confidentiality restrictions?', description: 'Any information that should NOT appear', type: 'textarea', required: false, section: 'Constraints' },
  ],

  prd: [
    { id: 'product_name', question: 'What is the product or feature name?', description: 'The name of the product/feature being specified', type: 'text', required: true, section: 'Product Overview' },
    { id: 'problem', question: 'What problem does this solve?', description: 'Describe the user pain point or business need', type: 'textarea', required: true, section: 'Product Overview' },
    { id: 'target_users', question: 'Who are the target users?', description: 'Describe user personas or segments', type: 'textarea', required: true, section: 'Product Overview' },
    { id: 'success_metrics', question: 'How will success be measured?', description: 'KPIs, OKRs, or measurable outcomes', type: 'textarea', required: true, section: 'Goals' },
    { id: 'scope_in', question: 'What is IN scope for this version?', description: 'Key features and capabilities to include', type: 'textarea', required: true, section: 'Scope' },
    { id: 'scope_out', question: 'What is OUT of scope?', description: 'Explicitly excluded features or concerns', type: 'textarea', required: false, section: 'Scope' },
    { id: 'technical_constraints', question: 'Any technical constraints or requirements?', description: 'Platform, language, performance, integration requirements', type: 'textarea', required: false, section: 'Technical' },
    { id: 'timeline', question: 'What is the target timeline?', description: 'Expected delivery date or sprint targets', type: 'text', required: false, section: 'Technical' },
    { id: 'dependencies', question: 'Are there external dependencies?', description: 'APIs, teams, services this depends on', type: 'textarea', required: false, section: 'Technical' },
    { id: 'tone', question: 'What writing style?', description: 'Select the documentation style', type: 'select', options: ['Technical & Detailed', 'High-Level Overview', 'User-Story Driven', 'Specification-Heavy'], required: true, section: 'Style' },
  ],

  book: [
    { id: 'genre', question: 'What genre or category is this book?', description: 'E.g., non-fiction business, technical manual, self-help, textbook', type: 'text', required: true, section: 'Overview' },
    { id: 'thesis', question: 'What is the central thesis or narrative?', description: 'The main argument, story, or message of the book', type: 'textarea', required: true, section: 'Overview' },
    { id: 'audience', question: 'Who is the target reader?', description: 'Describe the ideal reader: background, expertise level, interests', type: 'textarea', required: true, section: 'Overview' },
    { id: 'unique_angle', question: 'What makes this book unique?', description: 'How does it differ from existing books on the topic?', type: 'textarea', required: true, section: 'Overview' },
    { id: 'chapter_count', question: 'Approximately how many chapters?', description: 'Select a range', type: 'select', options: ['Short (5-10 chapters)', 'Medium (10-20 chapters)', 'Long (20-40 chapters)', 'Comprehensive (40+ chapters)'], required: true, section: 'Structure' },
    { id: 'chapter_length', question: 'Target words per chapter?', description: 'Average chapter length', type: 'select', options: ['Short (1,000-3,000)', 'Medium (3,000-6,000)', 'Long (6,000-10,000)', 'Very Long (10,000+)'], required: true, section: 'Structure' },
    { id: 'tone', question: 'What tone and voice?', description: 'How should the book read?', type: 'select', options: ['Academic & Authoritative', 'Conversational & Accessible', 'Professional & Polished', 'Narrative & Story-Driven', 'Instructional & How-To'], required: true, section: 'Style' },
    { id: 'key_topics', question: 'What are the major topics or themes?', description: 'List the main subjects each chapter should cover', type: 'textarea', required: true, section: 'Content' },
    { id: 'examples', question: 'Should it include case studies or examples?', description: 'Types of supporting examples to include', type: 'select', options: ['Yes, real-world case studies', 'Yes, fictional examples', 'Yes, both real and fictional', 'Minimal examples needed'], required: false, section: 'Content' },
    { id: 'references', question: 'Should it include citations and references?', description: 'Academic-style references or bibliography', type: 'select', options: ['Full academic citations', 'Informal references', 'Footnotes only', 'No references needed'], required: false, section: 'Content' },
  ],

  legal: [
    { id: 'doc_subtype', question: 'What type of legal document?', description: 'Select the specific type', type: 'select', options: ['Contract / Agreement', 'Policy Document', 'Terms of Service', 'Privacy Policy', 'Compliance Report', 'Legal Brief', 'Regulatory Filing', 'Other'], required: true, section: 'Document Type' },
    { id: 'jurisdiction', question: 'What jurisdiction(s) apply?', description: 'Country, state, or regulatory body', type: 'text', required: true, section: 'Document Type' },
    { id: 'parties', question: 'Who are the parties involved?', description: 'Names or descriptions of all parties', type: 'textarea', required: true, section: 'Parties' },
    { id: 'subject_matter', question: 'What is the subject matter?', description: 'Brief description of what this document covers', type: 'textarea', required: true, section: 'Content' },
    { id: 'key_terms', question: 'What are the key terms or provisions?', description: 'Essential clauses, obligations, or rights to include', type: 'textarea', required: true, section: 'Content' },
    { id: 'governing_law', question: 'What governing law applies?', description: 'Specific laws, regulations, or standards referenced', type: 'textarea', required: false, section: 'Legal Framework' },
    { id: 'effective_date', question: 'Effective date or term?', description: 'When does this document take effect?', type: 'text', required: false, section: 'Legal Framework' },
    { id: 'formality', question: 'Level of legal formality?', description: 'Select the appropriate level', type: 'select', options: ['Highly Formal (court-ready)', 'Standard Professional', 'Plain Language', 'Internal Use Only'], required: true, section: 'Style' },
    { id: 'disclaimers', question: 'Any required disclaimers?', description: 'Mandatory legal notices or disclaimers', type: 'textarea', required: false, section: 'Constraints' },
  ],

  research: [
    { id: 'title', question: 'What is the research topic or title?', description: 'Working title for the research paper', type: 'text', required: true, section: 'Overview' },
    { id: 'research_question', question: 'What is the primary research question?', description: 'The central question your research addresses', type: 'textarea', required: true, section: 'Overview' },
    { id: 'methodology', question: 'What methodology will be used?', description: 'Select research approach', type: 'select', options: ['Literature Review', 'Quantitative Analysis', 'Qualitative Research', 'Mixed Methods', 'Case Study', 'Meta-Analysis', 'Theoretical Framework'], required: true, section: 'Methodology' },
    { id: 'field', question: 'What academic field or discipline?', description: 'E.g., computer science, psychology, economics', type: 'text', required: true, section: 'Overview' },
    { id: 'hypothesis', question: 'What is the hypothesis or thesis statement?', description: 'The claim or position the paper will argue', type: 'textarea', required: true, section: 'Methodology' },
    { id: 'audience', question: 'Who is the target audience?', description: 'Academic peers, general public, policymakers, etc.', type: 'select', options: ['Academic Peers', 'Industry Professionals', 'General Public', 'Policymakers', 'Mixed Audience'], required: true, section: 'Style' },
    { id: 'citation_style', question: 'What citation style?', description: 'Select citation format', type: 'select', options: ['APA 7th Edition', 'MLA 9th Edition', 'Chicago/Turabian', 'IEEE', 'Harvard', 'Vancouver'], required: true, section: 'Style' },
    { id: 'length', question: 'Target length?', description: 'Approximate word count', type: 'select', options: ['Short Paper (3,000-5,000 words)', 'Standard (5,000-10,000 words)', 'Long Paper (10,000-20,000 words)', 'Thesis/Dissertation (20,000+ words)'], required: true, section: 'Style' },
    { id: 'key_literature', question: 'Key literature or foundational works?', description: 'Important papers, books, or authors to reference', type: 'textarea', required: false, section: 'Content' },
    { id: 'data_sources', question: 'What data sources will be used?', description: 'Databases, datasets, or data collection methods', type: 'textarea', required: false, section: 'Content' },
  ],

  custom: [
    { id: 'purpose', question: 'What is the purpose of this document?', description: 'Describe what this document should achieve', type: 'textarea', required: true, section: 'Overview' },
    { id: 'audience', question: 'Who will read this document?', description: 'Describe the target audience', type: 'textarea', required: true, section: 'Overview' },
    { id: 'tone', question: 'What tone should the document use?', description: 'Select the most appropriate tone', type: 'select', options: ['Formal & Professional', 'Conversational & Friendly', 'Technical & Detailed', 'Persuasive & Compelling', 'Instructional & Educational'], required: true, section: 'Style' },
    { id: 'length', question: 'Approximate target length?', description: 'Select a range', type: 'select', options: ['Short (1-10 pages)', 'Medium (10-50 pages)', 'Long (50-200 pages)', 'Very Long (200+ pages)'], required: true, section: 'Style' },
    { id: 'structure', question: 'Do you have a preferred structure?', description: 'Describe the sections or organization you want', type: 'textarea', required: false, section: 'Structure' },
    { id: 'key_topics', question: 'What topics should be covered?', description: 'List the main subjects or areas to address', type: 'textarea', required: true, section: 'Content' },
    { id: 'constraints', question: 'Any constraints or requirements?', description: 'Things to include or avoid', type: 'textarea', required: false, section: 'Constraints' },
    { id: 'references', question: 'Should it include references or citations?', description: 'Whether to cite external sources', type: 'select', options: ['Yes, with formal citations', 'Yes, informal references', 'No references needed'], required: false, section: 'Style' },
  ],
};

export interface QAQuestion {
  id: string;
  question: string;
  description: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect';
  options?: string[];
  required: boolean;
  section: string;
  mapping?: string[];
}

export const QUESTION_BANKS: Record<string, QAQuestion[]> = {
  business_report: [
    { id: 'audience', question: 'Who is the primary audience?', description: 'E.g., executives, investors, board members, department heads', type: 'text', required: true, section: 'Audience & Purpose', mapping: ['Executive Summary', 'Introduction'] },
    { id: 'secondary_audience', question: 'Are there secondary audiences?', description: 'Other stakeholders who may read this report', type: 'text', required: false, section: 'Audience & Purpose', mapping: ['Executive Summary', 'Introduction'] },
    { id: 'purpose', question: 'What is the primary purpose of this report?', description: 'What decision or action should this report support?', type: 'textarea', required: true, section: 'Audience & Purpose', mapping: ['Executive Summary', 'Introduction', 'Recommendations'] },
    { id: 'decision_context', question: 'What decisions will this report inform?', description: 'Specific decisions or actions the reader needs to make', type: 'textarea', required: false, section: 'Audience & Purpose', mapping: ['Recommendations', 'Conclusion'] },
    { id: 'scope', question: 'What time period does this report cover?', description: 'E.g., Q1 2026, FY 2025, Jan-Jun 2026', type: 'text', required: true, section: 'Scope', mapping: ['Introduction', 'Analysis'] },
    { id: 'geographic_scope', question: 'What geographic scope does this cover?', description: 'E.g., North America, Global, specific regions', type: 'text', required: false, section: 'Scope', mapping: ['Introduction', 'Analysis'] },
    { id: 'industry', question: 'What industry or sector?', description: 'Helps tailor terminology and benchmarks', type: 'text', required: false, section: 'Scope', mapping: ['Market Analysis', 'Analysis'] },
    { id: 'company_name', question: 'What company or organization is this for?', description: 'The entity this report represents', type: 'text', required: false, section: 'Scope', mapping: ['Executive Summary', 'Introduction'] },
    { id: 'tone', question: 'What tone should the report use?', description: 'Select the most appropriate tone', type: 'select', options: ['Formal & Professional', 'Data-Driven & Analytical', 'Executive Summary Style', 'Consultative & Advisory'], required: true, section: 'Style' },
    { id: 'length', question: 'Approximate target length?', description: 'Select a range', type: 'select', options: ['Short (5-15 pages)', 'Medium (15-50 pages)', 'Long (50-100 pages)', 'Comprehensive (100+ pages)'], required: true, section: 'Style' },
    { id: 'key_metrics', question: 'What are the key metrics or KPIs to focus on?', description: 'List the most important data points', type: 'textarea', required: false, section: 'Content', mapping: ['Key Findings', 'Analysis', 'Executive Summary'] },
    { id: 'key_challenges', question: 'What are the key challenges or problems to address?', description: 'Main issues the report should analyze', type: 'textarea', required: false, section: 'Content', mapping: ['Analysis', 'Key Findings', 'Recommendations'] },
    { id: 'competitors', question: 'Any competitors or comparison points to include?', description: 'Names of competitor companies or products', type: 'textarea', required: false, section: 'Content', mapping: ['Market Analysis', 'Competitive Landscape'] },
    { id: 'data_sources', question: 'What data sources should be referenced?', description: 'Internal databases, public data, surveys, etc.', type: 'textarea', required: false, section: 'Content', mapping: ['Methodology', 'Analysis'] },
    { id: 'data_visualization_needs', question: 'What types of data visualization are needed?', description: 'Charts, graphs, tables, etc.', type: 'multiselect', options: ['Bar/Column Charts', 'Line Graphs', 'Pie Charts', 'Tables', 'Dashboards', 'Infographics', 'None'], required: false, section: 'Content', mapping: ['Analysis', 'Key Findings'] },
    { id: 'executive_summary_focus', question: 'What should the executive summary emphasize?', description: 'Key takeaways for leadership', type: 'textarea', required: false, section: 'Content', mapping: ['Executive Summary'] },
    { id: 'confidentiality', question: 'Are there confidentiality restrictions?', description: 'Any information that should NOT appear', type: 'textarea', required: false, section: 'Constraints' },
  ],

  prd: [
    { id: 'product_name', question: 'What is the product or feature name?', description: 'The name of the product/feature being specified', type: 'text', required: true, section: 'Product Overview', mapping: ['Overview', 'Introduction'] },
    { id: 'problem', question: 'What problem does this solve?', description: 'Describe the user pain point or business need', type: 'textarea', required: true, section: 'Product Overview', mapping: ['Problem Statement', 'Overview'] },
    { id: 'target_users', question: 'Who are the target users?', description: 'Describe user personas or segments', type: 'textarea', required: true, section: 'Product Overview', mapping: ['User Personas', 'Target Audience'] },
    { id: 'user_journey', question: 'Describe the key user journey or workflow', description: 'How will users interact with this product/feature?', type: 'textarea', required: false, section: 'Product Overview', mapping: ['User Stories', 'User Experience'] },
    { id: 'success_metrics', question: 'How will success be measured?', description: 'KPIs, OKRs, or measurable outcomes', type: 'textarea', required: true, section: 'Goals', mapping: ['Success Metrics', 'Goals & Objectives'] },
    { id: 'business_impact', question: 'What is the expected business impact?', description: 'Revenue, cost savings, user growth, etc.', type: 'textarea', required: false, section: 'Goals', mapping: ['Business Case', 'Goals & Objectives'] },
    { id: 'scope_in', question: 'What is IN scope for this version?', description: 'Key features and capabilities to include', type: 'textarea', required: true, section: 'Scope', mapping: ['Requirements', 'Feature Specifications'] },
    { id: 'scope_out', question: 'What is OUT of scope?', description: 'Explicitly excluded features or concerns', type: 'textarea', required: false, section: 'Scope', mapping: ['Out of Scope', 'Future Considerations'] },
    { id: 'technical_constraints', question: 'Any technical constraints or requirements?', description: 'Platform, language, performance, integration requirements', type: 'textarea', required: false, section: 'Technical', mapping: ['Technical Requirements', 'Architecture'] },
    { id: 'security_requirements', question: 'Any security or compliance requirements?', description: 'Auth, data privacy, regulatory compliance', type: 'textarea', required: false, section: 'Technical', mapping: ['Security', 'Compliance'] },
    { id: 'timeline', question: 'What is the target timeline?', description: 'Expected delivery date or sprint targets', type: 'text', required: false, section: 'Technical', mapping: ['Timeline', 'Milestones'] },
    { id: 'dependencies', question: 'Are there external dependencies?', description: 'APIs, teams, services this depends on', type: 'textarea', required: false, section: 'Technical', mapping: ['Dependencies', 'Integration Points'] },
    { id: 'risks', question: 'What are the known risks?', description: 'Technical, business, or adoption risks', type: 'textarea', required: false, section: 'Technical', mapping: ['Risks & Mitigations'] },
    { id: 'tone', question: 'What writing style?', description: 'Select the documentation style', type: 'select', options: ['Technical & Detailed', 'High-Level Overview', 'User-Story Driven', 'Specification-Heavy'], required: true, section: 'Style' },
    { id: 'length', question: 'Approximate document length?', description: 'Select a range', type: 'select', options: ['Short (5-15 pages)', 'Medium (15-30 pages)', 'Long (30-60 pages)', 'Comprehensive (60+ pages)'], required: true, section: 'Style' },
  ],

  book: [
    { id: 'genre', question: 'What genre or category is this book?', description: 'E.g., non-fiction business, technical manual, self-help, textbook', type: 'text', required: true, section: 'Overview', mapping: ['Introduction', 'Preface'] },
    { id: 'thesis', question: 'What is the central thesis or narrative?', description: 'The main argument, story, or message of the book', type: 'textarea', required: true, section: 'Overview', mapping: ['Introduction', 'Preface'] },
    { id: 'audience', question: 'Who is the target reader?', description: 'Describe the ideal reader: background, expertise level, interests', type: 'textarea', required: true, section: 'Overview', mapping: ['Introduction', 'Preface'] },
    { id: 'unique_angle', question: 'What makes this book unique?', description: 'How does it differ from existing books on the topic?', type: 'textarea', required: true, section: 'Overview', mapping: ['Introduction'] },
    { id: 'author_expertise', question: 'What is the author\'s expertise or credentials?', description: 'Why is the author qualified to write this?', type: 'textarea', required: false, section: 'Overview', mapping: ['Introduction', 'About the Author'] },
    { id: 'competing_books', question: 'What are the main competing or similar books?', description: 'Books that cover similar territory', type: 'textarea', required: false, section: 'Overview', mapping: ['Introduction'] },
    { id: 'chapter_count', question: 'Approximately how many chapters?', description: 'Select a range', type: 'select', options: ['Short (5-10 chapters)', 'Medium (10-20 chapters)', 'Long (20-40 chapters)', 'Comprehensive (40+ chapters)'], required: true, section: 'Structure' },
    { id: 'chapter_length', question: 'Target words per chapter?', description: 'Average chapter length', type: 'select', options: ['Short (1,000-3,000)', 'Medium (3,000-6,000)', 'Long (6,000-10,000)', 'Very Long (10,000+)'], required: true, section: 'Structure' },
    { id: 'include_exercises', question: 'Should chapters include exercises or activities?', description: 'Interactive elements for the reader', type: 'select', options: ['Yes, end-of-chapter exercises', 'Yes, inline activities', 'Yes, both exercises and activities', 'No exercises needed'], required: false, section: 'Structure', mapping: ['Chapters'] },
    { id: 'tone', question: 'What tone and voice?', description: 'How should the book read?', type: 'select', options: ['Academic & Authoritative', 'Conversational & Accessible', 'Professional & Polished', 'Narrative & Story-Driven', 'Instructional & How-To'], required: true, section: 'Style' },
    { id: 'key_topics', question: 'What are the major topics or themes?', description: 'List the main subjects each chapter should cover', type: 'textarea', required: true, section: 'Content', mapping: ['Chapters'] },
    { id: 'key_takeaways', question: 'What key takeaways should readers walk away with?', description: 'The most important lessons or insights', type: 'textarea', required: false, section: 'Content', mapping: ['Conclusion', 'Chapters'] },
    { id: 'examples', question: 'Should it include case studies or examples?', description: 'Types of supporting examples to include', type: 'select', options: ['Yes, real-world case studies', 'Yes, fictional examples', 'Yes, both real and fictional', 'Minimal examples needed'], required: false, section: 'Content' },
    { id: 'references', question: 'Should it include citations and references?', description: 'Academic-style references or bibliography', type: 'select', options: ['Full academic citations', 'Informal references', 'Footnotes only', 'No references needed'], required: false, section: 'Content' },
    { id: 'foreword', question: 'Should there be a foreword or preface?', description: 'Introductory material before chapter 1', type: 'select', options: ['Yes, a preface by the author', 'Yes, a foreword by someone else', 'Both preface and foreword', 'No, start with Chapter 1'], required: false, section: 'Structure' },
  ],

  legal: [
    { id: 'doc_subtype', question: 'What type of legal document?', description: 'Select the specific type', type: 'select', options: ['Contract / Agreement', 'Policy Document', 'Terms of Service', 'Privacy Policy', 'Compliance Report', 'Legal Brief', 'Regulatory Filing', 'Other'], required: true, section: 'Document Type', mapping: ['Preamble', 'Definitions'] },
    { id: 'jurisdiction', question: 'What jurisdiction(s) apply?', description: 'Country, state, or regulatory body', type: 'text', required: true, section: 'Document Type', mapping: ['Governing Law', 'Jurisdiction'] },
    { id: 'parties', question: 'Who are the parties involved?', description: 'Names or descriptions of all parties', type: 'textarea', required: true, section: 'Parties', mapping: ['Parties', 'Preamble', 'Definitions'] },
    { id: 'party_roles', question: 'What are the roles of each party?', description: 'E.g., licensor/licensee, employer/employee', type: 'textarea', required: false, section: 'Parties', mapping: ['Parties', 'Obligations'] },
    { id: 'subject_matter', question: 'What is the subject matter?', description: 'Brief description of what this document covers', type: 'textarea', required: true, section: 'Content', mapping: ['Scope', 'Purpose', 'Recitals'] },
    { id: 'key_terms', question: 'What are the key terms or provisions?', description: 'Essential clauses, obligations, or rights to include', type: 'textarea', required: true, section: 'Content', mapping: ['Terms & Conditions', 'Obligations', 'Rights'] },
    { id: 'consideration', question: 'What consideration or payment terms apply?', description: 'Payment amounts, schedules, or exchange of value', type: 'textarea', required: false, section: 'Content', mapping: ['Payment Terms', 'Consideration'] },
    { id: 'termination', question: 'What are the termination conditions?', description: 'How and when can this agreement end?', type: 'textarea', required: false, section: 'Content', mapping: ['Termination', 'Duration'] },
    { id: 'governing_law', question: 'What governing law applies?', description: 'Specific laws, regulations, or standards referenced', type: 'textarea', required: false, section: 'Legal Framework', mapping: ['Governing Law'] },
    { id: 'effective_date', question: 'Effective date or term?', description: 'When does this document take effect?', type: 'text', required: false, section: 'Legal Framework', mapping: ['Effective Date', 'Term'] },
    { id: 'formality', question: 'Level of legal formality?', description: 'Select the appropriate level', type: 'select', options: ['Highly Formal (court-ready)', 'Standard Professional', 'Plain Language', 'Internal Use Only'], required: true, section: 'Style' },
    { id: 'length', question: 'Approximate document length?', description: 'Select a range', type: 'select', options: ['Short (2-10 pages)', 'Medium (10-30 pages)', 'Long (30-60 pages)', 'Comprehensive (60+ pages)'], required: true, section: 'Style' },
    { id: 'disclaimers', question: 'Any required disclaimers?', description: 'Mandatory legal notices or disclaimers', type: 'textarea', required: false, section: 'Constraints', mapping: ['Disclaimers', 'Notices'] },
    { id: 'confidentiality_clause', question: 'Is a confidentiality/NDA clause needed?', description: 'Whether parties must keep information confidential', type: 'select', options: ['Yes, mutual NDA', 'Yes, one-way NDA', 'No confidentiality clause needed'], required: false, section: 'Content', mapping: ['Confidentiality'] },
  ],

  research: [
    { id: 'title', question: 'What is the research topic or title?', description: 'Working title for the research paper', type: 'text', required: true, section: 'Overview', mapping: ['Title Page', 'Abstract'] },
    { id: 'research_question', question: 'What is the primary research question?', description: 'The central question your research addresses', type: 'textarea', required: true, section: 'Overview', mapping: ['Introduction', 'Abstract'] },
    { id: 'secondary_questions', question: 'Are there secondary research questions?', description: 'Supporting questions that help answer the primary question', type: 'textarea', required: false, section: 'Overview', mapping: ['Introduction'] },
    { id: 'methodology', question: 'What methodology will be used?', description: 'Select research approach', type: 'select', options: ['Literature Review', 'Quantitative Analysis', 'Qualitative Research', 'Mixed Methods', 'Case Study', 'Meta-Analysis', 'Theoretical Framework'], required: true, section: 'Methodology', mapping: ['Methodology'] },
    { id: 'field', question: 'What academic field or discipline?', description: 'E.g., computer science, psychology, economics', type: 'text', required: true, section: 'Overview', mapping: ['Introduction', 'Literature Review'] },
    { id: 'hypothesis', question: 'What is the hypothesis or thesis statement?', description: 'The claim or position the paper will argue', type: 'textarea', required: true, section: 'Methodology', mapping: ['Introduction', 'Methodology'] },
    { id: 'theoretical_framework', question: 'What theoretical framework underpins this research?', description: 'The theoretical lens or model used', type: 'textarea', required: false, section: 'Methodology', mapping: ['Literature Review', 'Methodology'] },
    { id: 'sample_population', question: 'What is the sample or study population?', description: 'Who/what is being studied?', type: 'textarea', required: false, section: 'Methodology', mapping: ['Methodology'] },
    { id: 'audience', question: 'Who is the target audience?', description: 'Academic peers, general public, policymakers, etc.', type: 'select', options: ['Academic Peers', 'Industry Professionals', 'General Public', 'Policymakers', 'Mixed Audience'], required: true, section: 'Style', mapping: ['Introduction'] },
    { id: 'citation_style', question: 'What citation style?', description: 'Select citation format', type: 'select', options: ['APA 7th Edition', 'MLA 9th Edition', 'Chicago/Turabian', 'IEEE', 'Harvard', 'Vancouver'], required: true, section: 'Style' },
    { id: 'length', question: 'Target length?', description: 'Approximate word count', type: 'select', options: ['Short Paper (3,000-5,000 words)', 'Standard (5,000-10,000 words)', 'Long Paper (10,000-20,000 words)', 'Thesis/Dissertation (20,000+ words)'], required: true, section: 'Style' },
    { id: 'key_literature', question: 'Key literature or foundational works?', description: 'Important papers, books, or authors to reference', type: 'textarea', required: false, section: 'Content', mapping: ['Literature Review'] },
    { id: 'data_sources', question: 'What data sources will be used?', description: 'Databases, datasets, or data collection methods', type: 'textarea', required: false, section: 'Content', mapping: ['Methodology', 'Results'] },
    { id: 'expected_findings', question: 'What findings do you expect?', description: 'Anticipated results or outcomes', type: 'textarea', required: false, section: 'Content', mapping: ['Results', 'Discussion'] },
    { id: 'limitations', question: 'What are the known limitations?', description: 'Constraints on the research scope or methodology', type: 'textarea', required: false, section: 'Content', mapping: ['Discussion', 'Conclusion'] },
  ],

  custom: [
    { id: 'purpose', question: 'What is the purpose of this document?', description: 'Describe what this document should achieve', type: 'textarea', required: true, section: 'Overview' },
    { id: 'audience', question: 'Who will read this document?', description: 'Describe the target audience', type: 'textarea', required: true, section: 'Overview' },
    { id: 'tone', question: 'What tone should the document use?', description: 'Select the most appropriate tone', type: 'select', options: ['Formal & Professional', 'Conversational & Friendly', 'Technical & Detailed', 'Persuasive & Compelling', 'Instructional & Educational'], required: true, section: 'Style' },
    { id: 'length', question: 'Approximate target length?', description: 'Select a range', type: 'select', options: ['Short (1-10 pages)', 'Medium (10-50 pages)', 'Long (50-200 pages)', 'Very Long (200+ pages)'], required: true, section: 'Style' },
    { id: 'structure', question: 'Do you have a preferred structure?', description: 'Describe the sections or organization you want', type: 'textarea', required: false, section: 'Structure' },
    { id: 'key_topics', question: 'What topics should be covered?', description: 'List the main subjects or areas to address', type: 'textarea', required: true, section: 'Content' },
    { id: 'key_requirements', question: 'Any specific requirements or must-haves?', description: 'Things that must be included', type: 'textarea', required: false, section: 'Content' },
    { id: 'constraints', question: 'Any constraints or requirements?', description: 'Things to include or avoid', type: 'textarea', required: false, section: 'Constraints' },
    { id: 'references', question: 'Should it include references or citations?', description: 'Whether to cite external sources', type: 'select', options: ['Yes, with formal citations', 'Yes, informal references', 'No references needed'], required: false, section: 'Style' },
  ],
};

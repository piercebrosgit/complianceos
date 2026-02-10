export interface DefaultTemplateSection {
  title: string;
  depth: number;
  order: number;
  contract: {
    purpose: string;
    required_terms?: string[];
    min_words?: number;
    max_words?: number;
  };
  children?: DefaultTemplateSection[];
}

export interface DefaultTemplate {
  id: string;
  name: string;
  description: string;
  doc_type: string;
  sections: DefaultTemplateSection[];
}

export const DEFAULT_TEMPLATES: DefaultTemplate[] = [
  {
    id: 'business-report-standard',
    name: 'Standard Business Report',
    description: 'A comprehensive business report with executive summary, analysis, and recommendations',
    doc_type: 'business_report',
    sections: [
      { title: 'Executive Summary', depth: 0, order: 0, contract: { purpose: 'High-level overview of key findings and recommendations', min_words: 300, max_words: 800 } },
      { title: 'Introduction', depth: 0, order: 1, contract: { purpose: 'Background context and report objectives', min_words: 200, max_words: 500 } },
      { title: 'Market Analysis', depth: 0, order: 2, contract: { purpose: 'Analysis of market conditions and trends', required_terms: ['market size', 'growth rate', 'trends'], min_words: 500, max_words: 2000 } },
      { title: 'Market Overview', depth: 1, order: 3, contract: { purpose: 'Current state of the market', min_words: 300 } },
      { title: 'Competitive Landscape', depth: 1, order: 4, contract: { purpose: 'Key competitors and positioning', min_words: 300 } },
      { title: 'Financial Overview', depth: 0, order: 5, contract: { purpose: 'Financial performance data and analysis', required_terms: ['revenue', 'expenses', 'profit'], min_words: 500, max_words: 2000 } },
      { title: 'Revenue Analysis', depth: 1, order: 6, contract: { purpose: 'Detailed revenue breakdown', min_words: 300 } },
      { title: 'Cost Structure', depth: 1, order: 7, contract: { purpose: 'Cost analysis and optimization opportunities', min_words: 300 } },
      { title: 'Strategic Recommendations', depth: 0, order: 8, contract: { purpose: 'Actionable recommendations based on analysis', min_words: 400, max_words: 1500 } },
      { title: 'Risk Assessment', depth: 0, order: 9, contract: { purpose: 'Key risks and mitigation strategies', min_words: 300, max_words: 1000 } },
      { title: 'Conclusion', depth: 0, order: 10, contract: { purpose: 'Summary of findings and next steps', min_words: 200, max_words: 500 } },
      { title: 'Appendix', depth: 0, order: 11, contract: { purpose: 'Supporting data, charts, and references', min_words: 100 } },
    ],
  },
  {
    id: 'prd-standard',
    name: 'Standard PRD',
    description: 'Product requirements document with problem statement, goals, user stories, and technical approach',
    doc_type: 'prd',
    sections: [
      { title: 'Overview', depth: 0, order: 0, contract: { purpose: 'Product summary and document purpose', min_words: 200, max_words: 500 } },
      { title: 'Problem Statement', depth: 0, order: 1, contract: { purpose: 'Clearly define the problem being solved', required_terms: ['user pain point', 'impact'], min_words: 300, max_words: 800 } },
      { title: 'Goals & Success Metrics', depth: 0, order: 2, contract: { purpose: 'Measurable objectives and KPIs', required_terms: ['KPI', 'success criteria'], min_words: 200, max_words: 600 } },
      { title: 'User Personas', depth: 0, order: 3, contract: { purpose: 'Target user descriptions and needs', min_words: 300, max_words: 1000 } },
      { title: 'User Stories & Use Cases', depth: 0, order: 4, contract: { purpose: 'Detailed user stories in standard format', min_words: 400, max_words: 2000 } },
      { title: 'Functional Requirements', depth: 0, order: 5, contract: { purpose: 'Detailed feature requirements', min_words: 500, max_words: 3000 } },
      { title: 'Non-Functional Requirements', depth: 0, order: 6, contract: { purpose: 'Performance, security, scalability requirements', min_words: 200, max_words: 800 } },
      { title: 'Technical Approach', depth: 0, order: 7, contract: { purpose: 'Architecture and technical implementation plan', min_words: 400, max_words: 1500 } },
      { title: 'Design & UX', depth: 0, order: 8, contract: { purpose: 'Design principles and UX considerations', min_words: 200, max_words: 800 } },
      { title: 'Scope & Limitations', depth: 0, order: 9, contract: { purpose: 'What is in and out of scope', min_words: 200, max_words: 500 } },
      { title: 'Timeline & Milestones', depth: 0, order: 10, contract: { purpose: 'Project timeline with key deliverables', min_words: 200, max_words: 600 } },
      { title: 'Risks & Mitigations', depth: 0, order: 11, contract: { purpose: 'Identified risks and mitigation strategies', min_words: 200, max_words: 600 } },
    ],
  },
  {
    id: 'book-nonfiction',
    name: 'Non-Fiction Book',
    description: 'Standard non-fiction book structure with front matter, chapters, and back matter',
    doc_type: 'book',
    sections: [
      { title: 'Preface', depth: 0, order: 0, contract: { purpose: 'Author introduction and book context', min_words: 500, max_words: 2000 } },
      { title: 'Introduction', depth: 0, order: 1, contract: { purpose: 'Set the stage, present the thesis, outline the book', min_words: 1000, max_words: 4000 } },
      { title: 'Chapter 1: Foundation', depth: 0, order: 2, contract: { purpose: 'Establish core concepts and background', min_words: 2000, max_words: 6000 } },
      { title: 'Chapter 2: The Problem', depth: 0, order: 3, contract: { purpose: 'Deep dive into the problem or challenge', min_words: 2000, max_words: 6000 } },
      { title: 'Chapter 3: The Framework', depth: 0, order: 4, contract: { purpose: 'Present the main framework or solution', min_words: 2000, max_words: 6000 } },
      { title: 'Chapter 4: Application', depth: 0, order: 5, contract: { purpose: 'How to apply the framework in practice', min_words: 2000, max_words: 6000 } },
      { title: 'Chapter 5: Case Studies', depth: 0, order: 6, contract: { purpose: 'Real-world examples and case studies', min_words: 2000, max_words: 6000 } },
      { title: 'Chapter 6: Advanced Topics', depth: 0, order: 7, contract: { purpose: 'Deeper exploration and edge cases', min_words: 2000, max_words: 6000 } },
      { title: 'Chapter 7: Future Directions', depth: 0, order: 8, contract: { purpose: 'Where the field is heading', min_words: 1500, max_words: 4000 } },
      { title: 'Conclusion', depth: 0, order: 9, contract: { purpose: 'Summarize key takeaways and call to action', min_words: 1000, max_words: 3000 } },
      { title: 'Acknowledgments', depth: 0, order: 10, contract: { purpose: 'Thank contributors and supporters', min_words: 200, max_words: 500 } },
      { title: 'Bibliography', depth: 0, order: 11, contract: { purpose: 'Complete list of references', min_words: 100 } },
    ],
  },
  {
    id: 'legal-contract',
    name: 'Legal Contract',
    description: 'Standard contract structure with recitals, terms, and signature blocks',
    doc_type: 'legal',
    sections: [
      { title: 'Recitals', depth: 0, order: 0, contract: { purpose: 'Background and purpose of the agreement', min_words: 100, max_words: 500 } },
      { title: 'Definitions', depth: 0, order: 1, contract: { purpose: 'Define key terms used throughout the document', min_words: 200, max_words: 1000 } },
      { title: 'Scope of Agreement', depth: 0, order: 2, contract: { purpose: 'Define what the agreement covers', min_words: 200, max_words: 800 } },
      { title: 'Rights and Obligations', depth: 0, order: 3, contract: { purpose: 'Detail the rights and duties of each party', min_words: 500, max_words: 2000 } },
      { title: 'Payment Terms', depth: 0, order: 4, contract: { purpose: 'Financial terms and payment schedule', min_words: 200, max_words: 800 } },
      { title: 'Term and Termination', depth: 0, order: 5, contract: { purpose: 'Duration and conditions for ending the agreement', min_words: 200, max_words: 600 } },
      { title: 'Confidentiality', depth: 0, order: 6, contract: { purpose: 'Obligations regarding confidential information', min_words: 200, max_words: 600 } },
      { title: 'Liability and Indemnification', depth: 0, order: 7, contract: { purpose: 'Limitations of liability and indemnity provisions', min_words: 200, max_words: 800 } },
      { title: 'Dispute Resolution', depth: 0, order: 8, contract: { purpose: 'How disputes will be resolved', min_words: 100, max_words: 400 } },
      { title: 'General Provisions', depth: 0, order: 9, contract: { purpose: 'Miscellaneous standard legal clauses', min_words: 200, max_words: 600 } },
      { title: 'Signatures', depth: 0, order: 10, contract: { purpose: 'Signature blocks for all parties', min_words: 50, max_words: 200 } },
    ],
  },
  {
    id: 'research-paper',
    name: 'Academic Research Paper',
    description: 'Standard academic paper with abstract, methodology, results, and discussion',
    doc_type: 'research',
    sections: [
      { title: 'Abstract', depth: 0, order: 0, contract: { purpose: 'Concise summary of the entire paper', min_words: 150, max_words: 350 } },
      { title: 'Introduction', depth: 0, order: 1, contract: { purpose: 'Background, research question, and significance', required_terms: ['research question', 'hypothesis'], min_words: 500, max_words: 2000 } },
      { title: 'Literature Review', depth: 0, order: 2, contract: { purpose: 'Survey of existing research and theoretical framework', min_words: 1000, max_words: 4000 } },
      { title: 'Methodology', depth: 0, order: 3, contract: { purpose: 'Research design, data collection, and analysis methods', required_terms: ['methodology', 'data collection'], min_words: 800, max_words: 3000 } },
      { title: 'Results', depth: 0, order: 4, contract: { purpose: 'Present findings objectively', min_words: 800, max_words: 3000 } },
      { title: 'Discussion', depth: 0, order: 5, contract: { purpose: 'Interpret results, compare with existing literature', min_words: 800, max_words: 3000 } },
      { title: 'Conclusion', depth: 0, order: 6, contract: { purpose: 'Summary, implications, and future research directions', min_words: 300, max_words: 1000 } },
      { title: 'References', depth: 0, order: 7, contract: { purpose: 'Complete bibliography of cited works', min_words: 100 } },
      { title: 'Appendices', depth: 0, order: 8, contract: { purpose: 'Supplementary materials, raw data, additional analysis', min_words: 100 } },
    ],
  },
];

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

// ---------------------------------------------------------------------------
// Common GRC questions reused across many categories
// ---------------------------------------------------------------------------
const COMMON_GRC_QUESTIONS: QAQuestion[] = [
  { id: 'org_name', question: 'What is the organization name?', description: 'Legal name of the organization', type: 'text', required: true, section: 'Organization' },
  { id: 'audience', question: 'Who is the target audience?', description: 'Primary readers: board, executives, auditors, all staff, etc.', type: 'text', required: true, section: 'Audience & Purpose' },
  { id: 'regulatory_scope', question: 'What regulatory frameworks apply?', description: 'E.g., GDPR, HIPAA, SOC 2, ISO 27001, PCI DSS', type: 'textarea', required: false, section: 'Scope' },
  { id: 'review_frequency', question: 'How often should this be reviewed?', description: 'Select review cadence', type: 'select', options: ['Annually', 'Semi-Annually', 'Quarterly', 'Monthly', 'As Needed'], required: true, section: 'Governance' },
  { id: 'approval_authority', question: 'Who is the approval authority?', description: 'Person or body that approves this document', type: 'text', required: false, section: 'Governance' },
  { id: 'classification', question: 'What is the document classification?', description: 'Sensitivity level', type: 'select', options: ['Public', 'Internal', 'Confidential', 'Restricted'], required: true, section: 'Governance' },
  { id: 'tone', question: 'What tone should the document use?', description: 'Select the most appropriate tone', type: 'select', options: ['Formal & Authoritative', 'Professional & Clear', 'Technical & Detailed', 'Plain Language'], required: true, section: 'Style' },
  { id: 'length', question: 'Approximate target length?', description: 'Select a range', type: 'select', options: ['Short (2-10 pages)', 'Medium (10-30 pages)', 'Long (30-60 pages)', 'Comprehensive (60+ pages)'], required: true, section: 'Style' },
];

export const QUESTION_BANKS: Record<string, QAQuestion[]> = {
  policy: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'applicable_frameworks', question: 'Which compliance frameworks does this policy support?', description: 'E.g., ISO 27001 A.5, NIST CSF, SOC 2 CC1', type: 'textarea', required: false, section: 'Scope', mapping: ['Purpose & Scope', 'Compliance & Enforcement'] },
    { id: 'policy_owner', question: 'Who owns this policy?', description: 'Department or individual responsible for maintenance', type: 'text', required: false, section: 'Governance', mapping: ['Roles & Responsibilities'] },
    { id: 'effective_date', question: 'What is the effective date?', description: 'When this policy takes effect', type: 'text', required: false, section: 'Governance', mapping: ['Purpose & Scope'] },
    { id: 'scope_description', question: 'What is the policy scope?', description: 'Who and what does this policy apply to?', type: 'textarea', required: true, section: 'Scope', mapping: ['Purpose & Scope'] },
    { id: 'exceptions_process', question: 'Is there an exception process?', description: 'How are exceptions to this policy handled?', type: 'select', options: ['Yes, formal exception process', 'Yes, case-by-case approval', 'No exceptions permitted'], required: false, section: 'Governance', mapping: ['Enforcement & Consequences', 'Compliance & Enforcement'] },
  ],

  compliance: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'framework', question: 'Which compliance framework is being assessed?', description: 'E.g., SOC 2, ISO 27001, HIPAA, PCI DSS, GDPR', type: 'text', required: true, section: 'Framework', mapping: ['Executive Summary', 'Scope & Methodology'] },
    { id: 'assessment_period', question: 'What period does this assessment cover?', description: 'E.g., Jan 2026 - Dec 2026', type: 'text', required: true, section: 'Scope', mapping: ['Scope & Methodology', 'Executive Summary'] },
    { id: 'assessor', question: 'Who performed the assessment?', description: 'Internal team or external auditor name', type: 'text', required: false, section: 'Scope', mapping: ['Scope & Methodology'] },
    { id: 'prior_findings', question: 'Were there findings from the prior assessment?', description: 'Summary of prior gaps or issues', type: 'textarea', required: false, section: 'Content', mapping: ['Findings & Gaps', 'Remediation Recommendations'] },
  ],

  risk: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'risk_appetite', question: 'What is the organization\'s risk appetite?', description: 'Low, moderate, or high tolerance for risk', type: 'select', options: ['Conservative (Low Risk Appetite)', 'Moderate', 'Aggressive (High Risk Appetite)'], required: true, section: 'Risk Context', mapping: ['Risk Evaluation & Prioritization', 'Executive Summary'] },
    { id: 'risk_methodology', question: 'What risk assessment methodology is used?', description: 'E.g., NIST RMF, ISO 31000, FAIR, custom', type: 'text', required: false, section: 'Risk Context', mapping: ['Risk Assessment Methodology', 'Methodology'] },
    { id: 'risk_categories', question: 'What risk categories should be covered?', description: 'E.g., strategic, operational, financial, compliance, technology', type: 'multiselect', options: ['Strategic', 'Operational', 'Financial', 'Compliance', 'Technology', 'Reputational'], required: false, section: 'Scope', mapping: ['Risk Identification'] },
    { id: 'assessment_scope', question: 'What is the scope of this assessment?', description: 'Enterprise-wide, specific department, or specific system', type: 'textarea', required: true, section: 'Scope', mapping: ['Executive Summary', 'Scope & Assets'] },
  ],

  contract: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'parties', question: 'Who are the parties to this agreement?', description: 'Names and roles of contracting parties', type: 'textarea', required: true, section: 'Parties', mapping: ['Parties & Background', 'Recitals'] },
    { id: 'jurisdiction', question: 'What jurisdiction governs this agreement?', description: 'Applicable governing law', type: 'text', required: true, section: 'Legal', mapping: ['General Provisions', 'Dispute Resolution'] },
    { id: 'contract_value', question: 'What is the contract value or pricing structure?', description: 'Financial terms overview', type: 'textarea', required: false, section: 'Financial', mapping: ['Fees & Payment', 'Pricing & Payment'] },
    { id: 'term_duration', question: 'What is the contract term?', description: 'Duration and renewal terms', type: 'text', required: false, section: 'Legal', mapping: ['Term & Renewal', 'Term & Termination'] },
    { id: 'data_handling', question: 'Does this agreement involve personal data processing?', description: 'Whether a DPA or data clauses are needed', type: 'select', options: ['Yes, DPA required', 'Yes, data clauses needed', 'No personal data involved'], required: false, section: 'Legal', mapping: ['Data Protection'] },
  ],

  vendor: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'vendor_name', question: 'What is the vendor name?', description: 'Name of the vendor being assessed', type: 'text', required: true, section: 'Vendor Info', mapping: ['Vendor Overview', 'Vendor Summary', 'Vendor Information'] },
    { id: 'vendor_services', question: 'What services does the vendor provide?', description: 'Description of products or services', type: 'textarea', required: true, section: 'Vendor Info', mapping: ['Vendor Overview', 'Assessment Scope'] },
    { id: 'vendor_tier', question: 'What is the vendor\'s risk tier?', description: 'Based on criticality and data access', type: 'select', options: ['Tier 1 (Critical)', 'Tier 2 (Important)', 'Tier 3 (Standard)', 'Tier 4 (Low Risk)'], required: false, section: 'Risk', mapping: ['Risk Rating & Recommendations'] },
    { id: 'data_access', question: 'What data does the vendor have access to?', description: 'Types of data shared with or accessible by the vendor', type: 'textarea', required: false, section: 'Risk', mapping: ['Data Handling Practices', 'Security Assessment'] },
  ],

  report: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'report_period', question: 'What period does this report cover?', description: 'Reporting period or date range', type: 'text', required: true, section: 'Scope', mapping: ['Executive Summary', 'Plan Purpose & Scope'] },
    { id: 'key_findings', question: 'What are the key findings or themes?', description: 'Top-level findings to highlight', type: 'textarea', required: false, section: 'Content', mapping: ['Executive Summary', 'Assessment Findings'] },
    { id: 'report_type', question: 'What type of report is this?', description: 'Help tailor the structure', type: 'select', options: ['Assessment/Audit Report', 'Incident Report', 'Planning Document', 'Status Report', 'Board Report'], required: false, section: 'Content' },
    { id: 'prior_actions', question: 'Are there prior action items to track?', description: 'Outstanding items from previous reports', type: 'textarea', required: false, section: 'Content', mapping: ['Remediation Status', 'Action Items'] },
  ],

  questionnaire: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'questionnaire_framework', question: 'Which questionnaire framework is this based on?', description: 'E.g., SIG Lite, CAIQ, custom, RFP', type: 'text', required: false, section: 'Framework', mapping: ['Company Overview'] },
    { id: 'responding_company', question: 'Which company is completing this questionnaire?', description: 'The entity providing responses', type: 'text', required: true, section: 'Respondent', mapping: ['Company Overview', 'General Information'] },
    { id: 'requesting_company', question: 'Who requested this questionnaire?', description: 'The entity that sent the questionnaire', type: 'text', required: false, section: 'Respondent', mapping: ['Cover Letter'] },
    { id: 'deadline', question: 'What is the submission deadline?', description: 'When responses are due', type: 'text', required: false, section: 'Respondent' },
  ],

  process: [
    ...COMMON_GRC_QUESTIONS,
    { id: 'process_owner', question: 'Who owns this process?', description: 'Team or individual responsible', type: 'text', required: true, section: 'Ownership', mapping: ['Roles & Responsibilities'] },
    { id: 'trigger', question: 'What triggers this process?', description: 'Events or conditions that start the process', type: 'textarea', required: false, section: 'Process', mapping: ['Purpose', 'Playbook Overview'] },
    { id: 'tools', question: 'What tools or systems are used?', description: 'Software, platforms, or tools involved', type: 'textarea', required: false, section: 'Process', mapping: ['Implementation Steps', 'Backup Procedures'] },
    { id: 'escalation_path', question: 'What is the escalation path?', description: 'Who to escalate to and when', type: 'textarea', required: false, section: 'Process', mapping: ['Escalation', 'Severity Assessment'] },
  ],

  general: [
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

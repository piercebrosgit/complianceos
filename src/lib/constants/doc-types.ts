export const DOC_TYPES = [
  {
    id: 'policy',
    label: 'Policies',
    description: 'Information security, acceptable use, data privacy, HR policies',
    icon: 'Shield',
  },
  {
    id: 'compliance',
    label: 'Compliance',
    description: 'Audit reports, gap analyses, compliance assessments',
    icon: 'ClipboardCheck',
  },
  {
    id: 'risk',
    label: 'Risk Management',
    description: 'Risk assessments, risk registers, BIA, treatment plans',
    icon: 'ShieldAlert',
  },
  {
    id: 'contract',
    label: 'Contracts',
    description: 'Service agreements, NDAs, DPAs, SLAs',
    icon: 'FileSignature',
  },
  {
    id: 'vendor',
    label: 'Vendor Management',
    description: 'Vendor assessments, due diligence, scorecards',
    icon: 'Building2',
  },
  {
    id: 'report',
    label: 'Reports & Plans',
    description: 'Business continuity, incident response, audit reports',
    icon: 'BarChart3',
  },
  {
    id: 'questionnaire',
    label: 'Questionnaires',
    description: 'Security questionnaires, RFP responses, self-assessments',
    icon: 'MessageSquare',
  },
  {
    id: 'process',
    label: 'Processes',
    description: 'SOPs, runbooks, playbooks, workflows',
    icon: 'GitBranch',
  },
  {
    id: 'general',
    label: 'General',
    description: 'Custom documents, memos, guides',
    icon: 'FileText',
  },
] as const;

export type DocTypeId = (typeof DOC_TYPES)[number]['id'];

/** Lookup a doc type definition by its id. */
export function getDocType(id: DocTypeId) {
  return DOC_TYPES.find((dt) => dt.id === id);
}

// ---------------------------------------------------------------------------
// Validation Profiles — per-doc-type defaults for the editor validation sidebar
// ---------------------------------------------------------------------------

export interface ValidationProfile {
  sectionLengthMinWords: number;
  showWordCount: boolean;
  defaultChecks: string[];
}

export const VALIDATION_PROFILES: Record<DocTypeId, ValidationProfile> = {
  policy: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'tone_consistency', 'lazy_writing', 'cross_references'],
  },
  compliance: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'tone_consistency', 'lazy_writing', 'cross_references'],
  },
  risk: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing', 'cross_references'],
  },
  contract: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'tone_consistency', 'lazy_writing', 'cross_references'],
  },
  vendor: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing', 'cross_references'],
  },
  report: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing', 'cross_references'],
  },
  questionnaire: {
    sectionLengthMinWords: 15,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing'],
  },
  process: {
    sectionLengthMinWords: 15,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing', 'cross_references'],
  },
  general: {
    sectionLengthMinWords: 30,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing'],
  },
};

export function getValidationProfile(docType: DocTypeId): ValidationProfile {
  return VALIDATION_PROFILES[docType] ?? VALIDATION_PROFILES.general;
}

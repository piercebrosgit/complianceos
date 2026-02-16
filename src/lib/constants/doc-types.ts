export const DOC_TYPES = [
  {
    id: 'business_report',
    label: 'Business Report',
    description: 'Annual reports, market analysis, strategic plans',
    icon: 'BarChart3',
  },
  {
    id: 'prd',
    label: 'Product Requirements',
    description: 'PRDs, specs, feature documentation',
    icon: 'FileText',
  },
  {
    id: 'book',
    label: 'Book / Long-Form',
    description: 'Books, manuals, comprehensive guides',
    icon: 'BookOpen',
  },
  {
    id: 'legal',
    label: 'Legal Document',
    description: 'Contracts, policies, compliance docs',
    icon: 'Scale',
  },
  {
    id: 'research',
    label: 'Research Paper',
    description: 'Academic papers, case studies, white papers',
    icon: 'GraduationCap',
  },
  {
    id: 'custom',
    label: 'Custom Document',
    description: 'Start from scratch with your own structure',
    icon: 'Pencil',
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
  business_report: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing', 'cross_references'],
  },
  prd: {
    sectionLengthMinWords: 15,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing', 'cross_references'],
  },
  book: {
    sectionLengthMinWords: 500,
    showWordCount: true,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'tone_consistency', 'lazy_writing', 'thematic_repetition', 'prose_quality', 'section_length'],
  },
  legal: {
    sectionLengthMinWords: 20,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'tone_consistency', 'lazy_writing', 'cross_references'],
  },
  research: {
    sectionLengthMinWords: 40,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'tone_consistency', 'lazy_writing', 'cross_references'],
  },
  custom: {
    sectionLengthMinWords: 30,
    showWordCount: false,
    defaultChecks: ['negative_constraints', 'duplication', 'structure', 'incomplete_content', 'lazy_writing'],
  },
};

export function getValidationProfile(docType: DocTypeId): ValidationProfile {
  return VALIDATION_PROFILES[docType] ?? VALIDATION_PROFILES.custom;
}

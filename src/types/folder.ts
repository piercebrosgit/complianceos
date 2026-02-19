export interface DocumentFolder {
  id: string;
  org_id: string;
  name: string;
  parent_id: string | null;
  category: string;
  color: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const DOCUMENT_CATEGORIES = [
  'policy',
  'contract',
  'audit_report',
  'questionnaire',
  'vendor_assessment',
  'general',
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  policy: 'Policy',
  contract: 'Contract',
  audit_report: 'Audit Report',
  questionnaire: 'Questionnaire',
  vendor_assessment: 'Vendor Assessment',
  general: 'General',
};

export const SUB_CATEGORIES: Record<string, string[]> = {
  policy: ['data_privacy', 'security', 'hr', 'financial', 'operational', 'it', 'compliance'],
  contract: ['nda', 'service_agreement', 'employment', 'vendor', 'lease', 'licensing'],
  audit_report: ['internal', 'external', 'compliance', 'financial', 'operational'],
  questionnaire: ['vendor_risk', 'security', 'compliance', 'due_diligence'],
  vendor_assessment: ['risk', 'performance', 'compliance', 'financial'],
  general: [],
};

export const SENSITIVITY_LEVELS = [
  'public',
  'internal',
  'confidential',
  'restricted',
] as const;

export type SensitivityLevel = (typeof SENSITIVITY_LEVELS)[number];

export const SENSITIVITY_LABELS: Record<SensitivityLevel, string> = {
  public: 'Public',
  internal: 'Internal',
  confidential: 'Confidential',
  restricted: 'Restricted',
};

export const FOLDER_CATEGORIES = [
  'policy',
  'contract',
  'audit_report',
  'questionnaire',
  'vendor_assessment',
  'general',
] as const;

export const NOTIFICATION_TYPES = [
  'policy_review_requested',
  'policy_review_completed',
  'policy_changes_requested',
  'policy_approved',
  'policy_published',
  'change_detected',
  'policy_review_due',
  'policy_review_overdue',
  'policy_needs_update',
  'document_generation_complete',
  'document_generation_failed',
  'contract_expiring',
  'contract_clause_proposed',
  'contract_non_compliance',
  'contract_clauses_extracted',
  'regulation_updated',
  'standard_updated',
  'non_compliance_detected',
  'document_json_extracted',
  'compliance_auto_mapped',
  'questionnaire_ai_completed',
  'questionnaire_submitted',
  'process_overdue',
  'vendor_assessment_due',
  'vendor_assessment_completed',
  'vendor_high_risk',
  'risk_auto_created',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface NotificationTypeConfig {
  type: NotificationType;
  label: string;
  description: string;
  defaultEmail: boolean;
  defaultEmailFrequency: 'immediate' | 'daily_digest' | 'weekly_digest';
}

export const NOTIFICATION_TYPE_CONFIGS: NotificationTypeConfig[] = [
  { type: 'policy_review_requested', label: 'Review Requested', description: 'You have been assigned to review a policy', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'policy_review_completed', label: 'Review Completed', description: 'A review you submitted has been completed', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'policy_changes_requested', label: 'Changes Requested', description: 'A reviewer requested changes on your policy', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'policy_approved', label: 'Policy Approved', description: 'Your policy has been approved', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'policy_published', label: 'Policy Published', description: 'A policy in your department was published', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'change_detected', label: 'Change Detected', description: 'A regulatory or organizational change was detected', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'policy_review_due', label: 'Review Due', description: 'A scheduled review cycle is approaching', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'policy_review_overdue', label: 'Review Overdue', description: 'A policy review is past due', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'policy_needs_update', label: 'Policy Needs Update', description: 'A change impact requires policy updates', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'document_generation_complete', label: 'Generation Complete', description: 'AI document generation finished', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'document_generation_failed', label: 'Generation Failed', description: 'AI document generation failed', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'contract_expiring', label: 'Contract Expiring', description: 'A contract is approaching its expiration date', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'contract_clause_proposed', label: 'Clause Proposed', description: 'An AI redline suggestion was generated', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'contract_non_compliance', label: 'Non-Compliance Found', description: 'A contract comparison found non-compliance issues', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'contract_clauses_extracted', label: 'Clauses Extracted', description: 'AI clause extraction completed', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'regulation_updated', label: 'Regulation Updated', description: 'A regulation in the knowledgebase was updated or amended', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'standard_updated', label: 'Standard Updated', description: 'A compliance standard in the knowledgebase was updated', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'non_compliance_detected', label: 'Non-Compliance Detected', description: 'Compliance gaps were detected during automated assessment', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'document_json_extracted', label: 'Document Extracted', description: 'AI document structure extraction completed', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'compliance_auto_mapped', label: 'Auto-Mapping Complete', description: 'AI completed auto-mapping policies to controls', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'questionnaire_ai_completed', label: 'AI Answering Complete', description: 'AI auto-answering completed for a questionnaire', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'questionnaire_submitted', label: 'Questionnaire Submitted', description: 'A questionnaire has been submitted', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'process_overdue', label: 'Process Overdue', description: 'A GRC process run is past due', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'vendor_assessment_due', label: 'Vendor Assessment Due', description: 'A vendor assessment is approaching its due date', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
  { type: 'vendor_assessment_completed', label: 'Vendor Assessment Completed', description: 'A vendor assessment has been completed', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'vendor_high_risk', label: 'Vendor High Risk', description: 'A vendor was assessed as high or critical risk', defaultEmail: true, defaultEmailFrequency: 'immediate' },
  { type: 'risk_auto_created', label: 'Risk Auto-Created', description: 'A new risk was automatically added to the register', defaultEmail: true, defaultEmailFrequency: 'daily_digest' },
];

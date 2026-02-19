export type { DefaultTemplate, DefaultTemplateSection } from './types';

import { POLICY_TEMPLATES } from './policy-templates';
import { COMPLIANCE_TEMPLATES } from './compliance-templates';
import { RISK_TEMPLATES } from './risk-templates';
import { CONTRACT_TEMPLATES } from './contract-templates';
import { VENDOR_TEMPLATES } from './vendor-templates';
import { REPORT_TEMPLATES } from './report-templates';
import { QUESTIONNAIRE_TEMPLATES } from './questionnaire-templates';
import { PROCESS_TEMPLATES } from './process-templates';
import { GENERAL_TEMPLATES } from './general-templates';

export const DEFAULT_TEMPLATES = [
  ...POLICY_TEMPLATES,
  ...COMPLIANCE_TEMPLATES,
  ...RISK_TEMPLATES,
  ...CONTRACT_TEMPLATES,
  ...VENDOR_TEMPLATES,
  ...REPORT_TEMPLATES,
  ...QUESTIONNAIRE_TEMPLATES,
  ...PROCESS_TEMPLATES,
  ...GENERAL_TEMPLATES,
];

export {
  POLICY_TEMPLATES,
  COMPLIANCE_TEMPLATES,
  RISK_TEMPLATES,
  CONTRACT_TEMPLATES,
  VENDOR_TEMPLATES,
  REPORT_TEMPLATES,
  QUESTIONNAIRE_TEMPLATES,
  PROCESS_TEMPLATES,
  GENERAL_TEMPLATES,
};

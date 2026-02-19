export interface PolicyDomain {
  id: string;
  label: string;
  description: string;
  icon: string; // lucide icon name
}

export const POLICY_DOMAINS: PolicyDomain[] = [
  { id: 'information-security', label: 'Information Security', description: 'Protect information assets and systems', icon: 'Shield' },
  { id: 'access-control', label: 'Access Control', description: 'Manage user access rights and authentication', icon: 'Lock' },
  { id: 'hr', label: 'Human Resources', description: 'Employment policies and procedures', icon: 'Users' },
  { id: 'legal', label: 'Legal & Regulatory', description: 'Legal compliance and contractual obligations', icon: 'Scale' },
  { id: 'privacy', label: 'Privacy & Data Protection', description: 'Personal data handling and privacy rights', icon: 'Eye' },
  { id: 'physical-security', label: 'Physical Security', description: 'Physical premises and asset protection', icon: 'Building' },
  { id: 'business-continuity', label: 'Business Continuity', description: 'Disaster recovery and operational resilience', icon: 'LifeBuoy' },
  { id: 'incident-response', label: 'Incident Response', description: 'Security incident detection and response', icon: 'AlertTriangle' },
  { id: 'vendor-management', label: 'Vendor Management', description: 'Third-party risk and vendor relationships', icon: 'Handshake' },
  { id: 'change-management', label: 'Change Management', description: 'System and process change control', icon: 'GitBranch' },
  { id: 'data-retention', label: 'Data Retention', description: 'Data lifecycle and retention schedules', icon: 'Database' },
  { id: 'acceptable-use', label: 'Acceptable Use', description: 'Acceptable use of technology and resources', icon: 'CheckCircle' },
  { id: 'risk-management', label: 'Risk Management', description: 'Enterprise risk identification and mitigation', icon: 'BarChart' },
  { id: 'compliance', label: 'Compliance', description: 'Regulatory and standards compliance', icon: 'ClipboardCheck' },
];

export const DOMAIN_PRESETS: Record<string, { label: string; domains: string[] }> = {
  'iso-27001-core': {
    label: 'ISO 27001 Core',
    domains: ['information-security', 'access-control', 'risk-management', 'incident-response', 'business-continuity', 'change-management'],
  },
  'full-isms': {
    label: 'Full ISMS',
    domains: ['information-security', 'access-control', 'risk-management', 'incident-response', 'business-continuity', 'change-management', 'vendor-management', 'data-retention', 'acceptable-use', 'physical-security'],
  },
  'privacy-focus': {
    label: 'Privacy Focus',
    domains: ['privacy', 'data-retention', 'access-control', 'legal'],
  },
  'hr-essentials': {
    label: 'HR Essentials',
    domains: ['hr', 'acceptable-use', 'privacy'],
  },
};

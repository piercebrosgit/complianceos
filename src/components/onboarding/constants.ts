// ---------------------------------------------------------------------------
// Onboarding Constants
// ---------------------------------------------------------------------------

export const STEPS = [
  { number: 1, label: 'Organization' },
  { number: 2, label: 'Frameworks' },
  { number: 3, label: 'Geography' },
  { number: 4, label: 'Data & Tech' },
  { number: 5, label: 'People & Ops' },
  { number: 6, label: 'Third Parties' },
  { number: 7, label: 'Controls' },
  { number: 8, label: 'Policies' },
]

export const FRAMEWORKS = [
  { key: 'iso27001', label: 'ISO 27001' },
  { key: 'soc2', label: 'SOC 2' },
  { key: 'gdpr', label: 'GDPR' },
  { key: 'pci_dss', label: 'PCI DSS' },
  { key: 'hipaa', label: 'HIPAA' },
  { key: 'nist_csf', label: 'NIST CSF' },
  { key: 'nist_800_53', label: 'NIST 800-53' },
  { key: 'pipeda', label: 'PIPEDA' },
  { key: 'ccpa', label: 'CCPA' },
]

export const INDUSTRIES = [
  { value: 'technology', label: 'Technology / SaaS' },
  { value: 'finance', label: 'Financial Services' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'retail', label: 'Retail / E-commerce' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'government', label: 'Government' },
  { value: 'education', label: 'Education' },
  { value: 'energy', label: 'Energy / Utilities' },
  { value: 'legal', label: 'Legal Services' },
  { value: 'consulting', label: 'Consulting / Professional Services' },
  { value: 'nonprofit', label: 'Non-profit' },
  { value: 'other', label: 'Other' },
]

export const DATA_TYPES = [
  { key: 'pii', label: 'PII (Personal Information)' },
  { key: 'financial', label: 'Financial Data' },
  { key: 'health', label: 'Health / Medical Data' },
  { key: 'payment_cards', label: 'Payment Card Data' },
  { key: 'intellectual_property', label: 'Intellectual Property' },
  { key: 'employee_data', label: 'Employee Data' },
  { key: 'customer_data', label: 'Customer Data' },
  { key: 'government_data', label: 'Government / Classified Data' },
]

export const CLOUD_PROVIDERS = [
  { key: 'aws', label: 'AWS' },
  { key: 'azure', label: 'Azure' },
  { key: 'gcp', label: 'Google Cloud' },
  { key: 'oracle', label: 'Oracle Cloud' },
  { key: 'ibm', label: 'IBM Cloud' },
  { key: 'other', label: 'Other' },
]

export const EMPLOYEE_COUNTS = [
  { value: '1-10', label: '1-10' },
  { value: '11-50', label: '11-50' },
  { value: '51-200', label: '51-200' },
  { value: '201-500', label: '201-500' },
  { value: '501-1000', label: '501-1,000' },
  { value: '1001-5000', label: '1,001-5,000' },
  { value: '5000+', label: '5,000+' },
]

export const SENSITIVE_DATA_VOLUMES = [
  { value: 'minimal', label: 'Minimal' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'significant', label: 'Significant' },
  { value: 'extensive', label: 'Extensive' },
]

export const INFRASTRUCTURE_TYPES = [
  { value: 'cloud', label: 'Cloud' },
  { value: 'on_premise', label: 'On-Premise' },
  { value: 'hybrid', label: 'Hybrid' },
]

export const VENDOR_COUNTS = [
  { value: '0-10', label: '0-10' },
  { value: '11-50', label: '11-50' },
  { value: '51-100', label: '51-100' },
  { value: '100+', label: '100+' },
]

export const RISK_FREQUENCIES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semi_annual', label: 'Semi-Annual' },
  { value: 'annual', label: 'Annual' },
  { value: 'none', label: 'Not yet established' },
]

export const POLICY_DOMAINS = [
  { key: 'information_security', label: 'Information Security Policy', iso: 'A.5' },
  { key: 'organization_of_security', label: 'Organization of Information Security', iso: 'A.6' },
  { key: 'human_resources_security', label: 'Human Resources Security', iso: 'A.7' },
  { key: 'asset_management', label: 'Asset Management', iso: 'A.8' },
  { key: 'access_control', label: 'Access Control', iso: 'A.9' },
  { key: 'cryptography', label: 'Cryptography', iso: 'A.10' },
  { key: 'physical_security', label: 'Physical & Environmental Security', iso: 'A.11' },
  { key: 'operations_security', label: 'Operations Security', iso: 'A.12' },
  { key: 'communications_security', label: 'Communications Security', iso: 'A.13' },
  { key: 'system_acquisition', label: 'System Acquisition & Development', iso: 'A.14' },
  { key: 'supplier_relationships', label: 'Supplier Relationships', iso: 'A.15' },
  { key: 'incident_management', label: 'Incident Management', iso: 'A.16' },
  { key: 'business_continuity', label: 'Business Continuity', iso: 'A.17' },
  { key: 'compliance', label: 'Compliance', iso: 'A.18' },
  { key: 'risk_management', label: 'Risk Management', iso: '' },
  { key: 'acceptable_use', label: 'Acceptable Use', iso: '' },
  { key: 'data_classification', label: 'Information Classification', iso: 'A.8.2' },
  { key: 'data_retention', label: 'Data Retention & Disposal', iso: '' },
  { key: 'mobile_teleworking', label: 'Mobile Device & Teleworking', iso: 'A.6.2' },
  { key: 'network_security', label: 'Network Security', iso: 'A.13.1' },
  { key: 'change_management', label: 'Change Management', iso: 'A.12.1.2' },
  { key: 'secure_development', label: 'Secure Development', iso: 'A.14.2' },
  { key: 'privacy', label: 'Privacy Policy', iso: '' },
  { key: 'third_party_access', label: 'Third Party Access', iso: 'A.15.1' },
]

export const PRESETS: Record<string, { label: string; description: string; domains: string[] }> = {
  iso27001_core: {
    label: 'ISO 27001 Core',
    description: 'All 14 Annex A domains',
    domains: [
      'information_security', 'organization_of_security', 'human_resources_security',
      'asset_management', 'access_control', 'cryptography', 'physical_security',
      'operations_security', 'communications_security', 'system_acquisition',
      'supplier_relationships', 'incident_management', 'business_continuity', 'compliance',
    ],
  },
  full_isms: {
    label: 'Full ISMS',
    description: 'All 24 policy domains',
    domains: POLICY_DOMAINS.map(d => d.key),
  },
  privacy_focus: {
    label: 'Privacy Focus',
    description: 'Privacy, classification, and retention',
    domains: ['privacy', 'data_classification', 'data_retention'],
  },
  startup_essential: {
    label: 'Startup Essential',
    description: 'Core policies for SOC 2 readiness',
    domains: [
      'information_security', 'access_control', 'operations_security',
      'incident_management', 'risk_management', 'acceptable_use',
      'change_management', 'human_resources_security',
    ],
  },
}

/** Maps the scan website industry label to our internal key */
export const INDUSTRY_LABEL_MAP: Record<string, string> = {
  'Technology / SaaS': 'technology',
  'Financial Services': 'finance',
  'Healthcare': 'healthcare',
  'Retail / E-commerce': 'retail',
  'Manufacturing': 'manufacturing',
  'Government': 'government',
  'Education': 'education',
  'Energy / Utilities': 'energy',
  'Professional Services': 'consulting',
  'Non-Profit': 'nonprofit',
}

/** Doc types expected per onboarding step */
export const STEP_DOC_TYPES: Record<number, string[]> = {
  4: ['report', 'compliance'],
  5: ['report', 'process'],
  6: ['contract', 'vendor', 'questionnaire'],
  8: ['policy'],
}

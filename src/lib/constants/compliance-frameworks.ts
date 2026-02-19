export interface ComplianceFramework {
  id: string;
  label: string;
  description: string;
  domains: string[]; // relevant policy domains
}

export const COMPLIANCE_FRAMEWORKS: ComplianceFramework[] = [
  { id: 'iso-27001', label: 'ISO 27001', description: 'Information security management systems', domains: ['information-security', 'access-control', 'risk-management', 'incident-response', 'business-continuity', 'change-management', 'vendor-management'] },
  { id: 'soc-2', label: 'SOC 2', description: 'Service organization controls', domains: ['information-security', 'access-control', 'change-management', 'risk-management', 'incident-response'] },
  { id: 'gdpr', label: 'GDPR', description: 'General Data Protection Regulation', domains: ['privacy', 'data-retention', 'access-control', 'incident-response'] },
  { id: 'hipaa', label: 'HIPAA', description: 'Health Insurance Portability and Accountability Act', domains: ['privacy', 'access-control', 'incident-response', 'physical-security'] },
  { id: 'pci-dss', label: 'PCI DSS', description: 'Payment Card Industry Data Security Standard', domains: ['information-security', 'access-control', 'physical-security', 'change-management'] },
  { id: 'nist-csf', label: 'NIST CSF', description: 'NIST Cybersecurity Framework', domains: ['information-security', 'risk-management', 'incident-response', 'access-control', 'business-continuity'] },
  { id: 'ccpa', label: 'CCPA', description: 'California Consumer Privacy Act', domains: ['privacy', 'data-retention'] },
  { id: 'fedramp', label: 'FedRAMP', description: 'Federal Risk and Authorization Management Program', domains: ['information-security', 'access-control', 'incident-response', 'change-management'] },
];

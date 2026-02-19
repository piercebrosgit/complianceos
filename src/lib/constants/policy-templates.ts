export interface PolicyTemplateSection {
  title: string;
  depth: number;       // 0 = chapter head, 1 = subsection
  required: boolean;
  prompt: string;       // brief guidance for the AI drafter
  minWords: number;
  maxWords: number;
  frameworkHints?: string[];  // sections only included when policy has these frameworks
}

const GENERIC_TEMPLATE: PolicyTemplateSection[] = [
  { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of this policy and who it applies to.', minWords: 200, maxWords: 400 },
  { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the core policy directives clearly and authoritatively.', minWords: 300, maxWords: 600 },
  { title: 'Roles & Responsibilities', depth: 0, required: true, prompt: 'Identify key roles and their obligations under this policy.', minWords: 200, maxWords: 400 },
  { title: 'Implementation Guidelines', depth: 0, required: true, prompt: 'Describe how the policy is put into practice operationally.', minWords: 200, maxWords: 500 },
  { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain consequences for non-compliance and enforcement mechanisms.', minWords: 150, maxWords: 300 },
  { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle, update process, and responsible parties.', minWords: 150, maxWords: 300 },
];

export const POLICY_TEMPLATES: Record<string, PolicyTemplateSection[]> = {
  'information-security': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of the information security policy and its applicability across the organization.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to protecting information assets, data integrity, confidentiality, and availability.', minWords: 300, maxWords: 600 },
    { title: 'Roles & Responsibilities', depth: 0, required: true, prompt: 'Detail CISO, IT security team, department heads, and employee responsibilities for information security.', minWords: 300, maxWords: 500 },
    { title: 'Asset Classification', depth: 1, required: true, prompt: 'Describe how information assets are classified (public, internal, confidential, restricted) and handling requirements for each level.', minWords: 200, maxWords: 400 },
    { title: 'Risk Assessment', depth: 1, required: false, prompt: 'Outline the risk assessment methodology, frequency, and how findings drive security controls.', minWords: 200, maxWords: 400, frameworkHints: ['iso-27001', 'nist-csf'] },
    { title: 'Incident Handling', depth: 0, required: true, prompt: 'Define incident classification, reporting procedures, response timelines, and escalation paths.', minWords: 200, maxWords: 400 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain consequences for non-compliance, disciplinary procedures, and enforcement mechanisms.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle, change management for security controls, and continuous improvement process.', minWords: 150, maxWords: 300 },
  ],

  'access-control': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define why access control is critical and which systems, users, and data are covered.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the principle of least privilege, need-to-know basis, and separation of duties requirements.', minWords: 300, maxWords: 600 },
    { title: 'User Access Management', depth: 0, required: true, prompt: 'Cover user registration, provisioning, role assignment, and deprovisioning processes.', minWords: 300, maxWords: 500 },
    { title: 'Authentication Requirements', depth: 1, required: true, prompt: 'Define password policies, multi-factor authentication, and session management requirements.', minWords: 200, maxWords: 400 },
    { title: 'Privileged Access', depth: 1, required: true, prompt: 'Describe controls for administrative and elevated-privilege accounts.', minWords: 200, maxWords: 400 },
    { title: 'Access Reviews', depth: 1, required: false, prompt: 'Define frequency and process for periodic access rights reviews and recertification.', minWords: 150, maxWords: 300, frameworkHints: ['iso-27001', 'soc-2'] },
    { title: 'Remote Access', depth: 1, required: true, prompt: 'Cover VPN requirements, remote desktop policies, and BYOD access controls.', minWords: 200, maxWords: 400 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain monitoring, audit logging, and consequences for unauthorized access.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update triggers for access control policies.', minWords: 150, maxWords: 300 },
  ],

  'hr': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of HR policies covering employment lifecycle, conduct, and workplace standards.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to fair employment, equal opportunity, and ethical workplace practices.', minWords: 300, maxWords: 600 },
    { title: 'Employment Lifecycle', depth: 0, required: true, prompt: 'Cover recruitment, onboarding, probation, performance management, and termination processes.', minWords: 300, maxWords: 500 },
    { title: 'Code of Conduct', depth: 1, required: true, prompt: 'Define expected professional behavior, ethics, and workplace conduct standards.', minWords: 200, maxWords: 400 },
    { title: 'Security Awareness Training', depth: 1, required: true, prompt: 'Outline mandatory training programs, frequency, and certification requirements.', minWords: 200, maxWords: 400 },
    { title: 'Disciplinary Procedures', depth: 1, required: true, prompt: 'Describe the progressive discipline process for policy violations.', minWords: 200, maxWords: 400 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain HR compliance monitoring, reporting channels, and enforcement mechanisms.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle, update process, and responsible parties for HR policies.', minWords: 150, maxWords: 300 },
  ],

  'legal': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of legal and regulatory compliance obligations across the organization.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to lawful operations, regulatory compliance, and ethical business practices.', minWords: 300, maxWords: 600 },
    { title: 'Regulatory Landscape', depth: 0, required: true, prompt: 'Identify key regulations, jurisdictions, and legal requirements applicable to the organization.', minWords: 300, maxWords: 500 },
    { title: 'Contractual Obligations', depth: 1, required: true, prompt: 'Describe contract management, review requirements, and approval authorities.', minWords: 200, maxWords: 400 },
    { title: 'Intellectual Property', depth: 1, required: true, prompt: 'Cover IP protection, copyright, trademarks, and trade secret management.', minWords: 200, maxWords: 400 },
    { title: 'Compliance Monitoring', depth: 1, required: false, prompt: 'Define processes for ongoing legal compliance monitoring and reporting.', minWords: 150, maxWords: 300, frameworkHints: ['soc-2', 'iso-27001'] },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain consequences for legal non-compliance, whistleblower protections, and enforcement.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle for legal policies and triggers for updates.', minWords: 150, maxWords: 300 },
  ],

  'privacy': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of the privacy policy and what personal data handling it covers.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to data privacy, individual rights, and lawful processing.', minWords: 300, maxWords: 600 },
    { title: 'Data Collection & Processing', depth: 0, required: true, prompt: 'Define lawful bases for processing, data minimization, and purpose limitation principles.', minWords: 300, maxWords: 500 },
    { title: 'Data Subject Rights', depth: 1, required: true, prompt: 'Describe how data subject rights (access, rectification, erasure, portability) are fulfilled.', minWords: 200, maxWords: 400 },
    { title: 'Data Protection Impact Assessments', depth: 1, required: false, prompt: 'Define when and how DPIAs are conducted for high-risk processing activities.', minWords: 200, maxWords: 400, frameworkHints: ['gdpr'] },
    { title: 'Cross-Border Data Transfers', depth: 1, required: false, prompt: 'Cover mechanisms for international data transfers (SCCs, adequacy decisions, binding corporate rules).', minWords: 200, maxWords: 400, frameworkHints: ['gdpr', 'ccpa'] },
    { title: 'Privacy by Design', depth: 1, required: true, prompt: 'Describe how privacy is embedded into system design, development, and procurement processes.', minWords: 200, maxWords: 400 },
    { title: 'Breach Notification', depth: 0, required: true, prompt: 'Define breach detection, assessment, notification timelines, and reporting obligations.', minWords: 200, maxWords: 400 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain privacy compliance monitoring, audits, and consequences for violations.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and triggers for privacy policy updates.', minWords: 150, maxWords: 300 },
  ],

  'physical-security': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of physical security covering premises, assets, and personnel safety.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to physical security of facilities, equipment, and personnel.', minWords: 300, maxWords: 600 },
    { title: 'Facility Access Controls', depth: 0, required: true, prompt: 'Describe perimeter security, entry controls, visitor management, and restricted area procedures.', minWords: 300, maxWords: 500 },
    { title: 'Asset Protection', depth: 1, required: true, prompt: 'Cover equipment security, secure disposal, and asset tracking requirements.', minWords: 200, maxWords: 400 },
    { title: 'Environmental Controls', depth: 1, required: true, prompt: 'Describe HVAC, fire suppression, power protection, and environmental monitoring for data centers/server rooms.', minWords: 200, maxWords: 400 },
    { title: 'Surveillance & Monitoring', depth: 1, required: false, prompt: 'Define CCTV, intrusion detection, and physical monitoring requirements.', minWords: 150, maxWords: 300, frameworkHints: ['pci-dss', 'hipaa'] },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain physical security audits, incident reporting, and enforcement measures.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update process for physical security policies.', minWords: 150, maxWords: 300 },
  ],

  'business-continuity': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of business continuity planning and disaster recovery preparedness.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to operational resilience and service continuity.', minWords: 300, maxWords: 600 },
    { title: 'Business Impact Analysis', depth: 0, required: true, prompt: 'Describe BIA methodology, RTO/RPO targets, and critical function prioritization.', minWords: 300, maxWords: 500 },
    { title: 'Recovery Strategies', depth: 1, required: true, prompt: 'Define recovery strategies for IT systems, data, communications, and facilities.', minWords: 200, maxWords: 400 },
    { title: 'Crisis Management', depth: 1, required: true, prompt: 'Outline crisis management team structure, communication plan, and decision authority.', minWords: 200, maxWords: 400 },
    { title: 'Testing & Exercises', depth: 1, required: true, prompt: 'Define the schedule and types of BCP/DR testing (tabletop, simulation, full failover).', minWords: 200, maxWords: 400 },
    { title: 'Supply Chain Continuity', depth: 1, required: false, prompt: 'Address critical supplier dependencies and alternate sourcing strategies.', minWords: 150, maxWords: 300, frameworkHints: ['iso-27001', 'nist-csf'] },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain compliance monitoring for BC requirements and enforcement mechanisms.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle, testing results review, and update triggers.', minWords: 150, maxWords: 300 },
  ],

  'incident-response': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of the incident response policy and types of incidents covered.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to rapid, effective incident detection and response.', minWords: 300, maxWords: 600 },
    { title: 'Incident Classification', depth: 0, required: true, prompt: 'Define severity levels, incident categories, and classification criteria.', minWords: 300, maxWords: 500 },
    { title: 'Detection & Reporting', depth: 1, required: true, prompt: 'Describe detection mechanisms, reporting channels, and initial triage procedures.', minWords: 200, maxWords: 400 },
    { title: 'Response Procedures', depth: 1, required: true, prompt: 'Outline containment, eradication, and recovery procedures for each severity level.', minWords: 200, maxWords: 400 },
    { title: 'Forensic Investigation', depth: 1, required: false, prompt: 'Define evidence collection, chain of custody, and forensic analysis requirements.', minWords: 200, maxWords: 400, frameworkHints: ['iso-27001', 'nist-csf', 'soc-2'] },
    { title: 'Communication & Notification', depth: 1, required: true, prompt: 'Cover internal escalation, external notification obligations, and public communications.', minWords: 200, maxWords: 400 },
    { title: 'Post-Incident Review', depth: 0, required: true, prompt: 'Describe lessons-learned processes, root cause analysis, and remediation tracking.', minWords: 200, maxWords: 400 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain compliance with notification regulations and enforcement mechanisms.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update triggers for IR procedures.', minWords: 150, maxWords: 300 },
  ],

  'vendor-management': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of vendor management covering third-party risk and supplier relationships.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to managing third-party risk throughout the vendor lifecycle.', minWords: 300, maxWords: 600 },
    { title: 'Vendor Assessment', depth: 0, required: true, prompt: 'Describe due diligence processes, risk rating criteria, and assessment methodology.', minWords: 300, maxWords: 500 },
    { title: 'Contractual Requirements', depth: 1, required: true, prompt: 'Define security, privacy, and compliance clauses required in vendor contracts.', minWords: 200, maxWords: 400 },
    { title: 'Ongoing Monitoring', depth: 1, required: true, prompt: 'Cover continuous monitoring, periodic reassessment, and performance tracking.', minWords: 200, maxWords: 400 },
    { title: 'Subcontractor Management', depth: 1, required: false, prompt: 'Address fourth-party risk and subcontractor oversight requirements.', minWords: 150, maxWords: 300, frameworkHints: ['iso-27001', 'soc-2'] },
    { title: 'Vendor Offboarding', depth: 1, required: true, prompt: 'Describe data return/destruction, access revocation, and contract termination procedures.', minWords: 200, maxWords: 400 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain vendor compliance monitoring and enforcement mechanisms.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update triggers for vendor management policies.', minWords: 150, maxWords: 300 },
  ],

  'change-management': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of change management covering systems, processes, and infrastructure changes.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to controlled, documented, and approved changes.', minWords: 300, maxWords: 600 },
    { title: 'Change Classification', depth: 0, required: true, prompt: 'Define change types (standard, normal, emergency) and their approval requirements.', minWords: 300, maxWords: 500 },
    { title: 'Change Request Process', depth: 1, required: true, prompt: 'Describe the change request lifecycle: submission, review, approval, implementation, and closure.', minWords: 200, maxWords: 400 },
    { title: 'Impact Assessment', depth: 1, required: true, prompt: 'Cover risk and impact assessment requirements for proposed changes.', minWords: 200, maxWords: 400 },
    { title: 'Testing & Validation', depth: 1, required: true, prompt: 'Define testing requirements before changes are deployed to production.', minWords: 200, maxWords: 400 },
    { title: 'Rollback Procedures', depth: 1, required: true, prompt: 'Describe rollback planning and execution for failed or problematic changes.', minWords: 150, maxWords: 300 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain change management compliance monitoring and enforcement.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle for change management procedures.', minWords: 150, maxWords: 300 },
  ],

  'data-retention': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of data retention policies and what data categories are covered.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to appropriate data lifecycle management and legal compliance.', minWords: 300, maxWords: 600 },
    { title: 'Retention Schedules', depth: 0, required: true, prompt: 'Define retention periods by data category, legal basis, and regulatory requirements.', minWords: 300, maxWords: 500 },
    { title: 'Data Disposal & Destruction', depth: 1, required: true, prompt: 'Describe secure data disposal methods for electronic and physical records.', minWords: 200, maxWords: 400 },
    { title: 'Legal Hold Procedures', depth: 1, required: true, prompt: 'Define processes for suspending data destruction during litigation or regulatory investigations.', minWords: 200, maxWords: 400 },
    { title: 'Archiving Standards', depth: 1, required: false, prompt: 'Cover data archiving formats, storage requirements, and retrieval procedures.', minWords: 150, maxWords: 300, frameworkHints: ['gdpr', 'ccpa', 'hipaa'] },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain compliance monitoring for retention schedules and enforcement.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle for retention schedules and policy updates.', minWords: 150, maxWords: 300 },
  ],

  'acceptable-use': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the scope of acceptable use covering technology resources, devices, and services.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s expectations for responsible use of technology and resources.', minWords: 300, maxWords: 600 },
    { title: 'Permitted & Prohibited Use', depth: 0, required: true, prompt: 'Clearly define what constitutes acceptable and unacceptable use of organizational resources.', minWords: 300, maxWords: 500 },
    { title: 'Email & Communications', depth: 1, required: true, prompt: 'Cover email use, messaging platforms, and professional communications standards.', minWords: 200, maxWords: 400 },
    { title: 'Internet & Social Media', depth: 1, required: true, prompt: 'Define internet browsing expectations and social media usage guidelines.', minWords: 200, maxWords: 400 },
    { title: 'Personal Device Use', depth: 1, required: true, prompt: 'Cover BYOD policies, personal device security requirements, and acceptable boundaries.', minWords: 200, maxWords: 400 },
    { title: 'Monitoring & Privacy', depth: 1, required: true, prompt: 'Disclose organizational monitoring capabilities and employee privacy expectations.', minWords: 150, maxWords: 300 },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain consequences for AUP violations and progressive discipline procedures.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update process for acceptable use policies.', minWords: 150, maxWords: 300 },
  ],

  'risk-management': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of the enterprise risk management policy and what risk domains it covers.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to systematic risk identification, assessment, and mitigation.', minWords: 300, maxWords: 600 },
    { title: 'Risk Framework', depth: 0, required: true, prompt: 'Describe the risk management framework, methodology, and appetite/tolerance levels.', minWords: 300, maxWords: 500 },
    { title: 'Risk Identification', depth: 1, required: true, prompt: 'Define processes for identifying risks across operational, strategic, and compliance domains.', minWords: 200, maxWords: 400 },
    { title: 'Risk Assessment & Scoring', depth: 1, required: true, prompt: 'Describe likelihood/impact scoring matrices, qualitative and quantitative assessment methods.', minWords: 200, maxWords: 400 },
    { title: 'Risk Treatment', depth: 1, required: true, prompt: 'Define risk treatment options: mitigation, transfer, acceptance, and avoidance criteria.', minWords: 200, maxWords: 400 },
    { title: 'Risk Monitoring & Reporting', depth: 1, required: true, prompt: 'Cover risk register maintenance, KRI tracking, and board/executive reporting.', minWords: 200, maxWords: 400 },
    { title: 'Integration with ISMS', depth: 1, required: false, prompt: 'Describe how risk management integrates with the information security management system.', minWords: 150, maxWords: 300, frameworkHints: ['iso-27001', 'nist-csf'] },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain risk management compliance monitoring and enforcement mechanisms.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update triggers for risk management policies.', minWords: 150, maxWords: 300 },
  ],

  'compliance': [
    { title: 'Purpose & Scope', depth: 0, required: true, prompt: 'Define the purpose of the compliance program and regulatory domains it covers.', minWords: 200, maxWords: 400 },
    { title: 'Policy Statement', depth: 0, required: true, prompt: 'State the organization\'s commitment to regulatory and standards compliance.', minWords: 300, maxWords: 600 },
    { title: 'Compliance Framework', depth: 0, required: true, prompt: 'Describe the compliance management framework, governance structure, and oversight.', minWords: 300, maxWords: 500 },
    { title: 'Regulatory Obligations', depth: 1, required: true, prompt: 'Identify key regulatory obligations and how they are tracked and satisfied.', minWords: 200, maxWords: 400 },
    { title: 'Compliance Monitoring', depth: 1, required: true, prompt: 'Define continuous compliance monitoring, control testing, and gap assessment processes.', minWords: 200, maxWords: 400 },
    { title: 'Audit Management', depth: 1, required: true, prompt: 'Cover internal and external audit planning, execution, and findings remediation.', minWords: 200, maxWords: 400 },
    { title: 'Training & Awareness', depth: 1, required: true, prompt: 'Describe compliance training programs, awareness campaigns, and certification requirements.', minWords: 200, maxWords: 400 },
    { title: 'Reporting & Escalation', depth: 1, required: false, prompt: 'Define compliance reporting cadence, escalation procedures, and board oversight.', minWords: 150, maxWords: 300, frameworkHints: ['soc-2', 'iso-27001'] },
    { title: 'Compliance & Enforcement', depth: 0, required: true, prompt: 'Explain compliance violation consequences and whistleblower protections.', minWords: 150, maxWords: 300 },
    { title: 'Review & Maintenance', depth: 0, required: true, prompt: 'Specify the review cycle and update triggers for the compliance program.', minWords: 150, maxWords: 300 },
  ],
};

/**
 * Get the template sections for a given domain, falling back to the generic template.
 */
export function getTemplateForDomain(domainId: string): PolicyTemplateSection[] {
  return POLICY_TEMPLATES[domainId] ?? GENERIC_TEMPLATE;
}

/**
 * Get template sections filtered by frameworks:
 * - Always includes sections with no frameworkHints
 * - Includes sections whose frameworkHints overlap with the provided frameworkIds
 */
export function getFilteredSections(
  domainId: string,
  frameworkIds: string[]
): PolicyTemplateSection[] {
  const template = getTemplateForDomain(domainId);
  return template.filter((section) => {
    if (!section.frameworkHints || section.frameworkHints.length === 0) return true;
    return section.frameworkHints.some((hint) => frameworkIds.includes(hint));
  });
}

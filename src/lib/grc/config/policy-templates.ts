/**
 * Policy Domain Templates
 *
 * Pre-defined templates for each ISO 27001 policy domain.
 * Each template provides standard section structure and domain-specific
 * guidance for the prose writer.
 */

export interface PolicySection {
  title: string
  depth: number
  summary: string
}

export interface PolicyTemplate {
  domain: string
  display_name: string
  description: string
  iso_reference: string
  relevant_frameworks: string[]
  sections: PolicySection[]
}

export const POLICY_TEMPLATES: PolicyTemplate[] = [
  // 1. Information Security Policy (A.5)
  {
    domain: 'information_security',
    display_name: 'Information Security Policy',
    description: 'Top-level policy establishing the organization\'s commitment to information security, defining objectives, principles, and the overall governance framework.',
    iso_reference: 'A.5',
    relevant_frameworks: ['iso27001', 'soc2', 'gdpr', 'pci_dss', 'hipaa'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'State the purpose of the information security policy and its importance to the organization.' },
      { title: 'Scope', depth: 1, summary: 'Define the scope of the policy including all information assets, personnel, systems, and third parties covered.' },
      { title: 'Definitions', depth: 1, summary: 'Define key terms used throughout the ISMS documentation: information asset, risk, vulnerability, threat, control, etc.' },
      { title: 'Information Security Objectives', depth: 1, summary: 'Establish the organization\'s information security objectives aligned with business goals, including confidentiality, integrity, and availability commitments.' },
      { title: 'Management Commitment', depth: 2, summary: 'Document senior management\'s commitment to information security, resource allocation, and accountability.' },
      { title: 'Security Principles', depth: 2, summary: 'Outline core security principles: defense in depth, least privilege, separation of duties, need-to-know.' },
      { title: 'Policy Framework', depth: 1, summary: 'Describe how this policy relates to the broader ISMS, subordinate policies, standards, and procedures.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Define security roles: CISO, DPO, security team, department heads, all employees. Specify accountability structure.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Define consequences of policy violations, disciplinary procedures, and compliance monitoring mechanisms.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Specify review frequency (annual minimum), change triggers, approval authority, and version control.' },
    ],
  },

  // 2. Organization of Information Security (A.6)
  {
    domain: 'organization_of_security',
    display_name: 'Organization of Information Security',
    description: 'Defines the internal organization of information security functions, responsibilities, segregation of duties, and coordination with external parties.',
    iso_reference: 'A.6',
    relevant_frameworks: ['iso27001', 'soc2'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Establish the organizational structure for managing information security.' },
      { title: 'Scope', depth: 1, summary: 'Cover all internal security functions, committees, and external coordination requirements.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: security governance, segregation of duties, information security committee, security coordinator.' },
      { title: 'Internal Organization', depth: 1, summary: 'Describe the information security governance structure including reporting lines and decision-making authority.' },
      { title: 'Security Committee', depth: 2, summary: 'Define the security committee\'s composition, charter, meeting frequency, quorum, and decision-making process.' },
      { title: 'Segregation of Duties', depth: 2, summary: 'Identify critical functions requiring separation and describe compensating controls where segregation is impractical.' },
      { title: 'Contact with Authorities', depth: 2, summary: 'Establish procedures for contacting law enforcement, regulatory bodies, and emergency services.' },
      { title: 'Contact with Special Interest Groups', depth: 2, summary: 'Define engagement with security forums, threat intelligence sharing groups, and professional associations.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Map security responsibilities to specific roles and departments across the organization.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Define monitoring and enforcement of organizational security responsibilities.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review triggers and version history.' },
    ],
  },

  // 3. Human Resources Security (A.7)
  {
    domain: 'human_resources_security',
    display_name: 'Human Resources Security',
    description: 'Controls for managing security before, during, and after employment including screening, awareness, and termination procedures.',
    iso_reference: 'A.7',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss', 'hipaa'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure employees and contractors understand their security responsibilities and are suitable for their roles.' },
      { title: 'Scope', depth: 1, summary: 'Cover all employees, contractors, temporary staff, and third-party personnel with access to organizational assets.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: screening, security awareness, acceptable use, disciplinary process, exit procedures.' },
      { title: 'Prior to Employment', depth: 1, summary: 'Pre-employment controls including background verification, reference checks, and terms of employment.' },
      { title: 'Background Screening', depth: 2, summary: 'Detail screening procedures proportionate to role sensitivity, legal constraints by jurisdiction, and re-screening triggers.' },
      { title: 'Terms & Conditions of Employment', depth: 2, summary: 'Security clauses in employment contracts including confidentiality agreements, acceptable use, and post-employment obligations.' },
      { title: 'During Employment', depth: 1, summary: 'Ongoing security responsibilities, awareness training, and management accountability.' },
      { title: 'Security Awareness & Training', depth: 2, summary: 'Training program structure: onboarding, annual refresher, role-specific training, phishing simulations, and effectiveness measurement.' },
      { title: 'Disciplinary Process', depth: 2, summary: 'Formal disciplinary process for security violations, escalation procedures, and documentation requirements.' },
      { title: 'Termination & Change of Employment', depth: 1, summary: 'Exit procedures including access revocation, asset return, knowledge transfer, and ongoing confidentiality obligations.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'HR, IT, department managers, and employee responsibilities for security throughout the employment lifecycle.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Compliance monitoring and enforcement mechanisms.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 4. Asset Management (A.8)
  {
    domain: 'asset_management',
    display_name: 'Asset Management',
    description: 'Policies for identifying, classifying, and protecting organizational information assets throughout their lifecycle.',
    iso_reference: 'A.8',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure all information assets are identified, classified, and protected according to their value and sensitivity.' },
      { title: 'Scope', depth: 1, summary: 'Cover all information assets: digital, physical, personnel, services, and intangible assets.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: information asset, asset owner, asset register, classification level, handling procedures.' },
      { title: 'Asset Inventory', depth: 1, summary: 'Requirements for maintaining a comprehensive asset register including ownership, location, and criticality assessment.' },
      { title: 'Asset Ownership', depth: 2, summary: 'Define asset ownership responsibilities including protection, access authorization, and periodic review.' },
      { title: 'Acceptable Use of Assets', depth: 2, summary: 'Rules for acceptable use of organizational assets including personal use restrictions and monitoring notice.' },
      { title: 'Information Classification', depth: 1, summary: 'Classification scheme (e.g., Public, Internal, Confidential, Restricted) with criteria and examples for each level.' },
      { title: 'Information Labeling', depth: 2, summary: 'Labeling requirements for each classification level across digital and physical media.' },
      { title: 'Asset Handling', depth: 2, summary: 'Handling procedures for each classification level: storage, transmission, disposal, and cross-border transfer.' },
      { title: 'Media Handling', depth: 1, summary: 'Controls for removable media, media in transit, and media disposal including sanitization standards.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Asset owners, custodians, and users\' responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Compliance monitoring and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 5. Access Control (A.9)
  {
    domain: 'access_control',
    display_name: 'Access Control',
    description: 'Controls for managing logical and physical access to systems and data based on business and security requirements.',
    iso_reference: 'A.9',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss', 'hipaa', 'gdpr'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure authorized access to information and prevent unauthorized access based on business and security requirements.' },
      { title: 'Scope', depth: 1, summary: 'Cover all systems, applications, networks, and data repositories requiring access control.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: access control, authentication, authorization, least privilege, RBAC, MFA, privileged access.' },
      { title: 'Access Control Policy', depth: 1, summary: 'Overarching access control principles: need-to-know, least privilege, default deny, and segregation of duties.' },
      { title: 'User Access Management', depth: 1, summary: 'User registration, provisioning, and de-provisioning procedures.' },
      { title: 'User Registration & De-registration', depth: 2, summary: 'Formal user registration process, unique identifiers, approval workflow, and timely de-registration on role change or termination.' },
      { title: 'Access Provisioning', depth: 2, summary: 'Formal access provisioning process including manager approval, documented requests, and role-based access assignment.' },
      { title: 'Privileged Access Management', depth: 2, summary: 'Controls for privileged accounts: separate credentials, enhanced logging, time-limited access, and regular review.' },
      { title: 'User Access Reviews', depth: 2, summary: 'Periodic access review process: frequency, scope, remediation of excess access, and documentation.' },
      { title: 'Authentication', depth: 1, summary: 'Authentication requirements including password policy, multi-factor authentication, and session management.' },
      { title: 'Password Policy', depth: 2, summary: 'Password complexity, length, rotation, history, and storage requirements.' },
      { title: 'Multi-Factor Authentication', depth: 2, summary: 'MFA requirements by system criticality, approved MFA methods, and exception process.' },
      { title: 'Application & System Access Control', depth: 1, summary: 'Controls for application-level access, API access, and system-level access restrictions.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'IT, security, managers, and users\' access control responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Access control monitoring, audit logging, and violation response.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 6. Cryptography (A.10)
  {
    domain: 'cryptography',
    display_name: 'Cryptography',
    description: 'Policy for the use of cryptographic controls to protect information confidentiality, integrity, and authenticity.',
    iso_reference: 'A.10',
    relevant_frameworks: ['iso27001', 'pci_dss', 'hipaa', 'gdpr'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure proper and effective use of cryptography to protect information confidentiality, integrity, and authenticity.' },
      { title: 'Scope', depth: 1, summary: 'Cover all use of cryptographic controls including encryption, digital signatures, and key management.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: encryption, decryption, key management, symmetric/asymmetric cryptography, digital signature, certificate authority, HSM.' },
      { title: 'Cryptographic Policy', depth: 1, summary: 'Requirements for when and how cryptography must be used, approved algorithms, and minimum key lengths.' },
      { title: 'Encryption Standards', depth: 2, summary: 'Approved encryption algorithms and minimum requirements for data at rest, data in transit, and data in use.' },
      { title: 'Key Management', depth: 1, summary: 'Full lifecycle key management: generation, distribution, storage, rotation, revocation, and destruction.' },
      { title: 'Key Generation & Storage', depth: 2, summary: 'Secure key generation procedures, HSM requirements, and key storage controls.' },
      { title: 'Key Rotation & Revocation', depth: 2, summary: 'Key rotation schedules, emergency revocation procedures, and crypto-period definitions.' },
      { title: 'Certificate Management', depth: 2, summary: 'PKI and certificate lifecycle management, trusted CAs, and certificate renewal procedures.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Key custodians, security team, and developer responsibilities for cryptographic controls.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Compliance verification and enforcement of cryptographic standards.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 7. Physical & Environmental Security (A.11)
  {
    domain: 'physical_security',
    display_name: 'Physical & Environmental Security',
    description: 'Controls for protecting physical premises, equipment, and supporting infrastructure from unauthorized access, damage, and interference.',
    iso_reference: 'A.11',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss', 'hipaa'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Prevent unauthorized physical access, damage, and interference to the organization\'s premises and information.' },
      { title: 'Scope', depth: 1, summary: 'Cover all facilities, secure areas, equipment rooms, and supporting infrastructure.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: secure area, security perimeter, physical access control, environmental control, clean desk.' },
      { title: 'Secure Areas', depth: 1, summary: 'Definition and protection requirements for secure areas including data centers, server rooms, and restricted zones.' },
      { title: 'Physical Security Perimeter', depth: 2, summary: 'Perimeter security controls: walls, doors, locks, barriers, reception areas, and surveillance.' },
      { title: 'Physical Entry Controls', depth: 2, summary: 'Entry control mechanisms: badge access, biometrics, visitor management, and access logging.' },
      { title: 'Visitor Management', depth: 2, summary: 'Visitor registration, escort requirements, access limitations, and visitor log retention.' },
      { title: 'Equipment Security', depth: 1, summary: 'Protection of equipment from environmental threats, power failures, and unauthorized access.' },
      { title: 'Equipment Siting & Protection', depth: 2, summary: 'Equipment placement, environmental controls (HVAC, fire suppression), and physical protection.' },
      { title: 'Cabling Security', depth: 2, summary: 'Network and power cabling protection from interception, interference, and damage.' },
      { title: 'Clear Desk & Clear Screen', depth: 1, summary: 'Clear desk policy for papers/media and clear screen policy for workstations.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Facilities management, security, and employee responsibilities for physical security.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Physical security audits and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 8. Operations Security (A.12)
  {
    domain: 'operations_security',
    display_name: 'Operations Security',
    description: 'Operational procedures and controls for secure IT operations including malware protection, backup, logging, and vulnerability management.',
    iso_reference: 'A.12',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure correct and secure operations of information processing facilities.' },
      { title: 'Scope', depth: 1, summary: 'Cover all operational IT environments including production, staging, and development systems.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: change management, malware, backup, logging, vulnerability, patch management.' },
      { title: 'Operational Procedures', depth: 1, summary: 'Documented operating procedures for information processing facilities and their management.' },
      { title: 'Change Management', depth: 2, summary: 'Change management process for IT systems: request, assessment, approval, implementation, and post-change review.' },
      { title: 'Capacity Management', depth: 2, summary: 'Monitoring and planning for adequate system capacity to meet current and projected needs.' },
      { title: 'Separation of Environments', depth: 2, summary: 'Separation of development, testing, and production environments to prevent unauthorized changes.' },
      { title: 'Protection from Malware', depth: 1, summary: 'Anti-malware controls, detection mechanisms, and user awareness for malware prevention.' },
      { title: 'Backup', depth: 1, summary: 'Backup policy covering scope, frequency, retention, encryption, testing, and offsite storage.' },
      { title: 'Logging & Monitoring', depth: 1, summary: 'Event logging requirements, log protection, administrator/operator logs, and clock synchronization.' },
      { title: 'Vulnerability Management', depth: 1, summary: 'Technical vulnerability management including scanning, assessment, patching, and risk acceptance procedures.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'IT operations, security, and system administrator responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Operational compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 9. Communications Security (A.13)
  {
    domain: 'communications_security',
    display_name: 'Communications Security',
    description: 'Controls for protecting information in networks and ensuring secure information transfer between parties.',
    iso_reference: 'A.13',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure protection of information in networks and supporting information transfer facilities.' },
      { title: 'Scope', depth: 1, summary: 'Cover all network infrastructure, communications channels, and information transfer mechanisms.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: network segmentation, firewall, VPN, TLS, information transfer, secure messaging.' },
      { title: 'Network Security Management', depth: 1, summary: 'Network controls, segmentation requirements, and monitoring for all network services.' },
      { title: 'Network Controls', depth: 2, summary: 'Firewall policies, intrusion detection/prevention, network access control, and wireless security.' },
      { title: 'Network Segmentation', depth: 2, summary: 'Segmentation strategy for separating trust zones, DMZs, and sensitive network segments.' },
      { title: 'Security of Network Services', depth: 2, summary: 'Security requirements for network services including SLAs, authentication, and encryption requirements.' },
      { title: 'Information Transfer', depth: 1, summary: 'Policies for secure information transfer including email, file sharing, and electronic messaging.' },
      { title: 'Information Transfer Policies & Procedures', depth: 2, summary: 'Approved methods for information transfer based on classification level.' },
      { title: 'Confidentiality & Non-Disclosure Agreements', depth: 2, summary: 'NDA requirements for information sharing with external parties.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Network team, security, and user responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Network security monitoring and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 10. System Acquisition, Development & Maintenance (A.14)
  {
    domain: 'system_acquisition',
    display_name: 'System Acquisition, Development & Maintenance',
    description: 'Security requirements for the acquisition, development, and maintenance of information systems throughout their lifecycle.',
    iso_reference: 'A.14',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure information security is an integral part of system acquisition, development, and maintenance.' },
      { title: 'Scope', depth: 1, summary: 'Cover all systems developed internally, acquired commercially, or developed by third parties.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: SDLC, security requirements, secure coding, code review, penetration testing, SAST/DAST.' },
      { title: 'Security Requirements for Information Systems', depth: 1, summary: 'Process for identifying and specifying security requirements in system acquisition and development projects.' },
      { title: 'Security in Development & Support Processes', depth: 1, summary: 'Secure development lifecycle requirements, coding standards, and change control.' },
      { title: 'Secure Development Policy', depth: 2, summary: 'Secure coding standards, OWASP guidelines, dependency management, and security training for developers.' },
      { title: 'System Change Control', depth: 2, summary: 'Change control procedures for development systems, code review requirements, and deployment approvals.' },
      { title: 'Secure System Engineering Principles', depth: 2, summary: 'Security architecture principles, threat modeling, and security design reviews.' },
      { title: 'Security Testing', depth: 1, summary: 'Security testing requirements including SAST, DAST, penetration testing, and acceptance criteria.' },
      { title: 'Protection of Test Data', depth: 2, summary: 'Controls for protecting test data, data masking, and restrictions on production data in test environments.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Development, security, QA, and project management responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Development security compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 11. Supplier Relationships (A.15)
  {
    domain: 'supplier_relationships',
    display_name: 'Supplier Relationships',
    description: 'Controls for managing security risks associated with supplier and third-party access to organizational assets and data.',
    iso_reference: 'A.15',
    relevant_frameworks: ['iso27001', 'soc2', 'gdpr', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure protection of organizational assets accessible to suppliers and manage security risks in the supplier relationship lifecycle.' },
      { title: 'Scope', depth: 1, summary: 'Cover all suppliers, vendors, and third parties with access to organizational information or systems.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: supplier, sub-processor, vendor assessment, SLA, data processing agreement, supply chain risk.' },
      { title: 'Information Security in Supplier Relationships', depth: 1, summary: 'Security requirements for supplier agreements and contracts.' },
      { title: 'Supplier Security Policy', depth: 2, summary: 'Organizational policy for managing supplier security risks including minimum security requirements.' },
      { title: 'Security Requirements in Agreements', depth: 2, summary: 'Required security clauses in supplier contracts: data protection, incident notification, audit rights, and termination provisions.' },
      { title: 'Supplier Assessment & Due Diligence', depth: 1, summary: 'Vendor assessment process including security questionnaires, audits, and certification verification.' },
      { title: 'ICT Supply Chain Security', depth: 2, summary: 'Specific controls for ICT supply chain risks including software integrity and hardware provenance.' },
      { title: 'Supplier Service Delivery Management', depth: 1, summary: 'Ongoing monitoring of supplier security performance, SLA compliance, and change management.' },
      { title: 'Monitoring & Review of Supplier Services', depth: 2, summary: 'Regular review of supplier performance, security posture, and contractual compliance.' },
      { title: 'Managing Changes to Supplier Services', depth: 2, summary: 'Process for managing changes to supplier services including risk reassessment.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Procurement, security, legal, and business owner responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Supplier compliance monitoring and remediation.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 12. Information Security Incident Management (A.16)
  {
    domain: 'incident_management',
    display_name: 'Information Security Incident Management',
    description: 'Procedures for detecting, reporting, assessing, responding to, and learning from information security incidents.',
    iso_reference: 'A.16',
    relevant_frameworks: ['iso27001', 'soc2', 'gdpr', 'pci_dss', 'hipaa', 'pipeda'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure a consistent and effective approach to managing information security incidents and events.' },
      { title: 'Scope', depth: 1, summary: 'Cover all information security incidents, events, and near-misses across the organization.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: security event, security incident, data breach, incident severity, incident response team, forensics.' },
      { title: 'Incident Management Framework', depth: 1, summary: 'Overview of the incident management lifecycle: preparation, detection, analysis, containment, eradication, recovery, lessons learned.' },
      { title: 'Incident Detection & Reporting', depth: 1, summary: 'Mechanisms for detecting and reporting security events and incidents including reporting channels and timelines.' },
      { title: 'Reporting Channels', depth: 2, summary: 'Internal and external reporting channels, anonymous reporting options, and contact information.' },
      { title: 'Reporting Obligations', depth: 2, summary: 'Mandatory reporting requirements under applicable regulations (GDPR 72-hour rule, PIPEDA breach notification, PCI DSS, etc.).' },
      { title: 'Incident Assessment & Classification', depth: 1, summary: 'Severity classification scheme, impact assessment criteria, and escalation thresholds.' },
      { title: 'Incident Response Procedures', depth: 1, summary: 'Detailed response procedures for containment, eradication, and recovery by incident type.' },
      { title: 'Evidence Collection & Forensics', depth: 2, summary: 'Procedures for preserving evidence, chain of custody, and digital forensics engagement criteria.' },
      { title: 'Post-Incident Review', depth: 1, summary: 'Lessons learned process, root cause analysis, and corrective action tracking.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Incident response team, management, legal, communications, and employee responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Incident response testing, tabletop exercises, and compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 13. Business Continuity (A.17)
  {
    domain: 'business_continuity',
    display_name: 'Business Continuity',
    description: 'Framework for maintaining and recovering critical business operations during and after a disruptive event.',
    iso_reference: 'A.17',
    relevant_frameworks: ['iso27001', 'soc2'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure information security continuity is embedded in the organization\'s business continuity management.' },
      { title: 'Scope', depth: 1, summary: 'Cover all critical business processes, supporting IT systems, and recovery requirements.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: BCP, DRP, BIA, RTO, RPO, MTPD, crisis management, business impact analysis.' },
      { title: 'Business Continuity Planning', depth: 1, summary: 'Business continuity management framework including governance, BIA methodology, and plan development.' },
      { title: 'Business Impact Analysis', depth: 2, summary: 'BIA process for identifying critical functions, dependencies, and acceptable downtime (RTO/RPO).' },
      { title: 'Continuity Strategy', depth: 2, summary: 'Continuity strategies for critical functions: alternate sites, redundant systems, and manual workarounds.' },
      { title: 'Disaster Recovery', depth: 1, summary: 'IT disaster recovery procedures including system recovery priorities, backup restoration, and failover procedures.' },
      { title: 'Recovery Procedures', depth: 2, summary: 'Step-by-step recovery procedures for critical systems and data restoration.' },
      { title: 'Information Security Continuity', depth: 1, summary: 'Maintaining security controls during and after a disruptive event, including crisis communications security.' },
      { title: 'Testing & Exercises', depth: 1, summary: 'BCP/DRP testing program: tabletop exercises, functional tests, full-scale drills, and test result documentation.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Crisis management team, business owners, IT, and all employees\' continuity responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Continuity plan compliance and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 14. Compliance (A.18)
  {
    domain: 'compliance',
    display_name: 'Compliance',
    description: 'Framework for ensuring compliance with legal, regulatory, and contractual requirements related to information security.',
    iso_reference: 'A.18',
    relevant_frameworks: ['iso27001', 'soc2', 'gdpr', 'pci_dss', 'hipaa', 'pipeda'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure compliance with legal, statutory, regulatory, and contractual obligations related to information security.' },
      { title: 'Scope', depth: 1, summary: 'Cover all applicable legal, regulatory, and contractual requirements across all jurisdictions of operation.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: compliance, regulatory requirement, contractual obligation, audit, intellectual property, privacy.' },
      { title: 'Identification of Applicable Legislation', depth: 1, summary: 'Process for identifying and documenting all applicable legal and regulatory requirements by jurisdiction.' },
      { title: 'Intellectual Property Rights', depth: 2, summary: 'Controls for protecting intellectual property including software licensing, copyright, and proprietary information.' },
      { title: 'Protection of Records', depth: 2, summary: 'Record retention requirements by regulation, protection from loss/destruction, and disposal procedures.' },
      { title: 'Privacy & Protection of Personal Information', depth: 1, summary: 'Privacy compliance requirements under applicable data protection regulations (GDPR, PIPEDA, HIPAA, etc.).' },
      { title: 'Regulation of Cryptographic Controls', depth: 2, summary: 'Compliance with cryptographic control regulations, export restrictions, and cross-border transfer requirements.' },
      { title: 'Information Security Reviews', depth: 1, summary: 'Independent review program, internal audit, and compliance testing.' },
      { title: 'Independent Review', depth: 2, summary: 'Requirements for independent security reviews and external audits.' },
      { title: 'Technical Compliance Review', depth: 2, summary: 'Technical compliance checking including vulnerability assessments and configuration reviews.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Legal, compliance, internal audit, and management responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Compliance monitoring, reporting, and non-compliance remediation.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 15. Risk Management (non-Annex A)
  {
    domain: 'risk_management',
    display_name: 'Risk Management',
    description: 'Framework for systematic identification, assessment, treatment, and monitoring of information security risks.',
    iso_reference: '\u2014',
    relevant_frameworks: ['iso27001', 'soc2'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Establish a systematic approach to identifying, assessing, treating, and monitoring information security risks.' },
      { title: 'Scope', depth: 1, summary: 'Cover all information assets, processes, and systems within the ISMS scope.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: risk, threat, vulnerability, likelihood, impact, risk appetite, risk treatment, residual risk, risk owner.' },
      { title: 'Risk Management Framework', depth: 1, summary: 'Overall risk management approach: methodology selection, context establishment, and integration with business processes.' },
      { title: 'Risk Assessment Methodology', depth: 1, summary: 'Detailed risk assessment methodology: asset-based vs scenario-based, likelihood/impact scales, and risk calculation.' },
      { title: 'Risk Identification', depth: 2, summary: 'Techniques for identifying risks: threat catalogues, vulnerability scans, incident data, and stakeholder input.' },
      { title: 'Risk Analysis & Evaluation', depth: 2, summary: 'Risk analysis process: qualitative/quantitative assessment, risk matrix, and evaluation against risk criteria.' },
      { title: 'Risk Treatment', depth: 1, summary: 'Risk treatment options (mitigate, accept, transfer, avoid), treatment plan development, and residual risk acceptance.' },
      { title: 'Risk Acceptance', depth: 2, summary: 'Risk acceptance criteria, authority levels, and documentation requirements.' },
      { title: 'Risk Monitoring & Review', depth: 1, summary: 'Ongoing risk monitoring, periodic reassessment triggers, and risk register maintenance.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Risk owners, security team, management, and board-level risk oversight responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Risk management compliance and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 16. Acceptable Use (non-Annex A)
  {
    domain: 'acceptable_use',
    display_name: 'Acceptable Use',
    description: 'Rules governing the acceptable use of organizational information systems, devices, and resources by employees and contractors.',
    iso_reference: '\u2014',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Define acceptable and unacceptable use of organizational information systems and resources.' },
      { title: 'Scope', depth: 1, summary: 'Cover all users of organizational systems including employees, contractors, and temporary personnel.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: acceptable use, personal use, authorized use, system resources, monitoring.' },
      { title: 'General Use & Ownership', depth: 1, summary: 'Organizational ownership of systems and data, user acknowledgment, and monitoring notice.' },
      { title: 'Acceptable Use of IT Systems', depth: 1, summary: 'Permitted uses of computers, networks, email, internet, and software.' },
      { title: 'Email & Communications', depth: 2, summary: 'Acceptable use of email, instant messaging, and other communication tools including personal use limits.' },
      { title: 'Internet Use', depth: 2, summary: 'Internet access guidelines, prohibited content categories, streaming/download restrictions, and web filtering.' },
      { title: 'Personal Use', depth: 2, summary: 'Scope of permitted personal use of organizational systems, time limits, and restrictions.' },
      { title: 'Prohibited Activities', depth: 1, summary: 'Explicitly prohibited activities: unauthorized access, unauthorized software, circumventing controls, harassment, illegal activity.' },
      { title: 'BYOD & Mobile Devices', depth: 1, summary: 'Bring-your-own-device policy, mobile device management requirements, and personal device restrictions.' },
      { title: 'Monitoring & Privacy', depth: 1, summary: 'Organization\'s right to monitor, user privacy expectations, and consent requirements.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'User, manager, and IT responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Violation reporting, disciplinary actions, and compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 17. Information Classification (A.8.2)
  {
    domain: 'data_classification',
    display_name: 'Information Classification',
    description: 'Detailed classification scheme for information assets based on sensitivity, regulatory requirements, and business value.',
    iso_reference: 'A.8.2',
    relevant_frameworks: ['iso27001', 'soc2', 'gdpr', 'pci_dss', 'hipaa'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Establish a consistent classification scheme to ensure information receives appropriate protection based on its sensitivity and value.' },
      { title: 'Scope', depth: 1, summary: 'Cover all information in any form: digital, physical, verbal, and visual.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: classification level, data owner, data custodian, data steward, labeling, handling.' },
      { title: 'Classification Scheme', depth: 1, summary: 'Define classification levels (e.g., Public, Internal, Confidential, Restricted) with clear criteria and examples for each.' },
      { title: 'Public', depth: 2, summary: 'Definition, examples, and handling requirements for public/unclassified information.' },
      { title: 'Internal', depth: 2, summary: 'Definition, examples, and handling requirements for internal-use-only information.' },
      { title: 'Confidential', depth: 2, summary: 'Definition, examples, and handling requirements for confidential information including PII and business-sensitive data.' },
      { title: 'Restricted', depth: 2, summary: 'Definition, examples, and handling requirements for the highest classification level including regulated data types.' },
      { title: 'Classification Process', depth: 1, summary: 'How to classify information: who classifies, when to classify, reclassification triggers, and dispute resolution.' },
      { title: 'Handling Requirements by Classification', depth: 1, summary: 'Specific handling requirements for each classification level: storage, transmission, sharing, printing, and disposal.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Data owners, custodians, stewards, and all employees\' classification responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Classification compliance monitoring and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 18. Data Retention & Disposal (non-Annex A)
  {
    domain: 'data_retention',
    display_name: 'Data Retention & Disposal',
    description: 'Policy governing the retention periods, archival procedures, and secure disposal of organizational data and records.',
    iso_reference: '\u2014',
    relevant_frameworks: ['iso27001', 'gdpr', 'pci_dss', 'hipaa', 'pipeda'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Define retention periods and disposal procedures for all organizational data to meet legal, regulatory, and business requirements.' },
      { title: 'Scope', depth: 1, summary: 'Cover all data in any format: digital records, physical documents, backups, and archived data.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: retention period, disposal, sanitization, archival, legal hold, data lifecycle.' },
      { title: 'Retention Schedule', depth: 1, summary: 'Retention periods by data category aligned with legal/regulatory requirements (GDPR, PIPEDA, tax laws, industry regulations).' },
      { title: 'Financial Records', depth: 2, summary: 'Retention requirements for financial records, tax documents, and audit trails.' },
      { title: 'Employee Records', depth: 2, summary: 'Retention requirements for HR records, performance reviews, and employment documentation.' },
      { title: 'Customer Data', depth: 2, summary: 'Retention requirements for customer PII, transaction records, and communications.' },
      { title: 'Legal & Compliance Records', depth: 2, summary: 'Retention requirements for contracts, legal correspondence, and regulatory filings.' },
      { title: 'Data Disposal Procedures', depth: 1, summary: 'Secure disposal methods by media type: digital sanitization (NIST 800-88), physical destruction, and third-party disposal.' },
      { title: 'Legal Holds', depth: 1, summary: 'Procedures for implementing and releasing legal holds on data subject to litigation or regulatory investigation.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Data owners, records management, legal, and IT responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Retention compliance monitoring and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 19. Mobile Device & Teleworking (A.6.2)
  {
    domain: 'mobile_teleworking',
    display_name: 'Mobile Device & Teleworking',
    description: 'Security controls for mobile devices and remote working arrangements to protect organizational information outside the office.',
    iso_reference: 'A.6.2',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure security of information when using mobile devices and working remotely.' },
      { title: 'Scope', depth: 1, summary: 'Cover all mobile devices and remote working arrangements used to access organizational information.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: mobile device, BYOD, MDM, remote access, VPN, teleworking, hot-desking.' },
      { title: 'Mobile Device Policy', depth: 1, summary: 'Security requirements for mobile devices: registration, configuration, encryption, and remote wipe capability.' },
      { title: 'Organization-Owned Devices', depth: 2, summary: 'Requirements for organization-issued devices: baseline configuration, MDM enrollment, and usage restrictions.' },
      { title: 'BYOD Requirements', depth: 2, summary: 'Requirements for personal devices: minimum security standards, container/separation requirements, and consent.' },
      { title: 'Teleworking Policy', depth: 1, summary: 'Security requirements for remote working: secure workspace, network security, and physical security of information.' },
      { title: 'Remote Access Security', depth: 2, summary: 'VPN requirements, multi-factor authentication, session management, and split-tunnel restrictions.' },
      { title: 'Home Office Security', depth: 2, summary: 'Physical security of the home office, screen privacy, secure document handling, and family/visitor controls.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'IT, security, managers, and remote workers\' responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Mobile device and teleworking compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 20. Network Security (A.13.1)
  {
    domain: 'network_security',
    display_name: 'Network Security',
    description: 'Detailed network security controls including architecture, segmentation, monitoring, and wireless security.',
    iso_reference: 'A.13.1',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Protect organizational information in networks and ensure the security of network infrastructure.' },
      { title: 'Scope', depth: 1, summary: 'Cover all network infrastructure: LAN, WAN, wireless, VPN, cloud networking, and network services.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: firewall, IDS/IPS, VLAN, DMZ, zero trust, micro-segmentation, NAC, WAF.' },
      { title: 'Network Architecture', depth: 1, summary: 'Network architecture principles: defense in depth, segmentation strategy, and zero-trust principles.' },
      { title: 'Firewall Management', depth: 1, summary: 'Firewall policy management: rule review, change procedures, default deny, and documentation requirements.' },
      { title: 'Intrusion Detection & Prevention', depth: 2, summary: 'IDS/IPS deployment, tuning, alert handling, and integration with incident management.' },
      { title: 'Network Access Control', depth: 2, summary: 'NAC implementation, device posture assessment, and quarantine procedures for non-compliant devices.' },
      { title: 'Wireless Security', depth: 1, summary: 'Wireless network security: WPA3 requirements, guest network isolation, rogue AP detection.' },
      { title: 'Network Monitoring', depth: 1, summary: 'Network traffic monitoring, anomaly detection, flow analysis, and SIEM integration.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Network team, security, and management responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Network security compliance and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 21. Change Management (A.12.1.2)
  {
    domain: 'change_management',
    display_name: 'Change Management',
    description: 'Procedures for managing changes to information systems, infrastructure, and processes in a controlled manner.',
    iso_reference: 'A.12.1.2',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure all changes to information systems are controlled, assessed for risk, and properly approved.' },
      { title: 'Scope', depth: 1, summary: 'Cover all changes to IT systems, infrastructure, applications, configurations, and processes.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: change request, CAB, standard change, normal change, emergency change, rollback.' },
      { title: 'Change Management Process', depth: 1, summary: 'End-to-end change management process: request, assessment, approval, implementation, review.' },
      { title: 'Change Classification', depth: 2, summary: 'Change categories (standard, normal, emergency), risk assessment criteria, and approval requirements for each.' },
      { title: 'Change Advisory Board', depth: 2, summary: 'CAB composition, meeting frequency, decision-making authority, and escalation procedures.' },
      { title: 'Change Implementation', depth: 1, summary: 'Implementation procedures: scheduling, communication, testing, and deployment controls.' },
      { title: 'Rollback Procedures', depth: 2, summary: 'Rollback planning, criteria for triggering rollback, and post-rollback verification.' },
      { title: 'Emergency Changes', depth: 1, summary: 'Emergency change process: expedited approval, post-implementation review, and retrospective documentation.' },
      { title: 'Post-Implementation Review', depth: 1, summary: 'Review process for verifying change success, documenting lessons learned, and closing change records.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Change manager, CAB, implementers, and stakeholder responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Change management compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 22. Secure Development (A.14.2)
  {
    domain: 'secure_development',
    display_name: 'Secure Development',
    description: 'Security requirements and controls for software development including secure coding practices, testing, and deployment.',
    iso_reference: 'A.14.2',
    relevant_frameworks: ['iso27001', 'soc2', 'pci_dss'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Ensure security is designed and implemented within the development lifecycle of applications and systems.' },
      { title: 'Scope', depth: 1, summary: 'Cover all in-house development, outsourced development, and open-source software integration.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: SSDLC, threat modeling, secure coding, OWASP, code review, SAST, DAST, SCA, CI/CD security.' },
      { title: 'Secure Software Development Lifecycle', depth: 1, summary: 'Integration of security into each SDLC phase: requirements, design, implementation, testing, deployment, maintenance.' },
      { title: 'Security Requirements', depth: 2, summary: 'Process for gathering and specifying security requirements during the design phase.' },
      { title: 'Threat Modeling', depth: 2, summary: 'Threat modeling methodology, when to perform threat models, and documentation requirements.' },
      { title: 'Secure Coding Standards', depth: 1, summary: 'Coding standards based on OWASP Top 10, language-specific guidelines, and input validation requirements.' },
      { title: 'Code Review & Analysis', depth: 1, summary: 'Code review requirements: peer review, SAST tools, and remediation SLAs by finding severity.' },
      { title: 'Dependency Management', depth: 2, summary: 'Open-source and third-party dependency management: SCA scanning, vulnerability monitoring, and approved libraries.' },
      { title: 'Security Testing', depth: 1, summary: 'Security testing requirements: DAST, penetration testing, and security acceptance criteria.' },
      { title: 'Secure Deployment', depth: 1, summary: 'CI/CD pipeline security, deployment approvals, secrets management, and infrastructure as code security.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Developers, security engineers, QA, and management responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Development security compliance.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 23. Privacy Policy (non-Annex A)
  {
    domain: 'privacy',
    display_name: 'Privacy Policy',
    description: 'Comprehensive privacy policy addressing data protection requirements under GDPR, PIPEDA, and other applicable privacy regulations.',
    iso_reference: '\u2014',
    relevant_frameworks: ['gdpr', 'pipeda', 'hipaa', 'iso27001'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Establish the organization\'s commitment to protecting personal data and complying with applicable privacy regulations.' },
      { title: 'Scope', depth: 1, summary: 'Cover all processing of personal data by the organization, its employees, and processors.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: personal data, sensitive personal data, data subject, data controller, data processor, processing, consent, DPO, DPIA.' },
      { title: 'Privacy Principles', depth: 1, summary: 'Core data protection principles: lawfulness, fairness, transparency, purpose limitation, data minimization, accuracy, storage limitation, integrity, accountability.' },
      { title: 'Lawful Basis for Processing', depth: 1, summary: 'Legal bases for processing personal data: consent, contract, legal obligation, vital interests, public task, legitimate interests.' },
      { title: 'Consent Management', depth: 2, summary: 'Consent collection, recording, withdrawal mechanisms, and special category data consent requirements.' },
      { title: 'Data Subject Rights', depth: 1, summary: 'Procedures for handling data subject rights: access, rectification, erasure, restriction, portability, objection, and automated decision-making.' },
      { title: 'Request Handling Procedures', depth: 2, summary: 'Process for receiving, verifying, and responding to data subject requests within regulatory timelines.' },
      { title: 'Data Protection Impact Assessments', depth: 1, summary: 'When and how to conduct DPIAs, consultation with the DPO, and documentation requirements.' },
      { title: 'International Data Transfers', depth: 1, summary: 'Controls for cross-border data transfers: adequacy decisions, SCCs, BCRs, and transfer impact assessments.' },
      { title: 'Data Breach Notification', depth: 1, summary: 'Breach notification procedures: assessment, authority notification (72 hours GDPR), and data subject notification criteria.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'DPO, data owners, processors, and all employees\' privacy responsibilities.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Privacy compliance monitoring, audits, and enforcement.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },

  // 24. Third Party Access (A.15.1)
  {
    domain: 'third_party_access',
    display_name: 'Third Party Access',
    description: 'Controls for granting, managing, and revoking third-party access to organizational systems and data.',
    iso_reference: 'A.15.1',
    relevant_frameworks: ['iso27001', 'soc2', 'gdpr', 'pci_dss', 'hipaa'],
    sections: [
      { title: 'Purpose', depth: 1, summary: 'Control and monitor access by third parties to organizational information and systems.' },
      { title: 'Scope', depth: 1, summary: 'Cover all third-party access including vendors, consultants, auditors, and business partners.' },
      { title: 'Definitions', depth: 1, summary: 'Define terms: third party, vendor, contractor, privileged access, remote access, data processing agreement.' },
      { title: 'Third Party Access Policy', depth: 1, summary: 'General principles for third-party access: minimum necessary, time-limited, monitored, and contractually bound.' },
      { title: 'Access Request & Approval', depth: 1, summary: 'Formal process for requesting, assessing, and approving third-party access including business justification.' },
      { title: 'Risk Assessment', depth: 2, summary: 'Risk assessment process before granting third-party access: data sensitivity, access scope, and security posture.' },
      { title: 'Contractual Requirements', depth: 1, summary: 'Required contractual clauses: DPAs, confidentiality, security requirements, audit rights, and incident notification.' },
      { title: 'Data Processing Agreements', depth: 2, summary: 'DPA requirements under GDPR/PIPEDA: processing instructions, sub-processor controls, and data return/deletion.' },
      { title: 'Access Controls for Third Parties', depth: 1, summary: 'Technical controls: dedicated accounts, MFA, VPN, jump servers, session recording, and access logging.' },
      { title: 'Monitoring & Review', depth: 1, summary: 'Ongoing monitoring of third-party access: access reviews, activity logging, and periodic reassessment.' },
      { title: 'Access Revocation', depth: 1, summary: 'Access revocation procedures on contract termination, personnel changes, or security concerns.' },
      { title: 'Roles & Responsibilities', depth: 1, summary: 'Business owners, IT, security, and procurement responsibilities for third-party access.' },
      { title: 'Compliance & Enforcement', depth: 1, summary: 'Third-party access compliance monitoring.' },
      { title: 'Review & Revision History', depth: 1, summary: 'Review frequency and version history.' },
    ],
  },
]

/**
 * Get a policy template by domain key
 */
export function getPolicyTemplate(domain: string): PolicyTemplate | undefined {
  return POLICY_TEMPLATES.find(t => t.domain === domain)
}

/**
 * Get all policy templates
 */
export function getAllPolicyTemplates(): PolicyTemplate[] {
  return POLICY_TEMPLATES
}

/**
 * Quick-pick presets for policy selection
 */
export const POLICY_PRESETS: Record<string, { label: string; description: string; domains: string[] }> = {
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
    domains: POLICY_TEMPLATES.map(t => t.domain),
  },
  privacy_focus: {
    label: 'Privacy Focus',
    description: 'Privacy, data classification, and data retention',
    domains: ['privacy', 'data_classification', 'data_retention'],
  },
}

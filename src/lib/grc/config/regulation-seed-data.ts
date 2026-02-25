/**
 * Regulation Seed Data
 * ~30 major global/state-level data regulations, standards, and frameworks.
 * Used by POST /api/v1/admin/regulations/import for idempotent upserts.
 */

export interface RegulationArticle {
  id: string
  title: string
  summary: string
  topics: string[]
}

export interface ChangeLogEntry {
  date: string
  summary: string
}

export interface RegulationSeedEntry {
  name: string
  full_name: string
  jurisdiction: string
  reg_type: 'regulation' | 'standard' | 'framework'
  description: string
  effective_date: string // YYYY-MM-DD
  last_amended: string | null
  source_url: string
  status: 'active' | 'superseded' | 'draft' | 'repealed'
  topics: string[]
  requirements_json: { articles: RegulationArticle[] }
  change_log: ChangeLogEntry[]
}

export const SEED_VERSION = '1.0.0'

export const REGULATION_SEED_DATA: RegulationSeedEntry[] = [
  // =========================================================================
  // STANDARDS & FRAMEWORKS (5)
  // =========================================================================
  {
    name: 'ISO 27001',
    full_name: 'ISO/IEC 27001:2022 Information Security Management Systems',
    jurisdiction: 'International',
    reg_type: 'standard',
    description: 'International standard for establishing, implementing, maintaining, and continually improving an information security management system (ISMS).',
    effective_date: '2022-10-25',
    last_amended: null,
    source_url: 'https://www.iso.org/standard/27001',
    status: 'active',
    topics: ['information_security', 'risk_management', 'access_control', 'incident_management', 'business_continuity'],
    requirements_json: {
      articles: [
        { id: 'A.5', title: 'Organizational Controls', summary: 'Policies for information security, roles and responsibilities, segregation of duties, contact with authorities.', topics: ['governance', 'information_security'] },
        { id: 'A.6', title: 'People Controls', summary: 'Screening, terms of employment, information security awareness and training, disciplinary process.', topics: ['human_resources', 'training'] },
        { id: 'A.7', title: 'Physical Controls', summary: 'Physical security perimeters, entry controls, securing offices and facilities, protection against threats.', topics: ['physical_security'] },
        { id: 'A.8', title: 'Technological Controls', summary: 'User endpoint devices, privileged access, information access restriction, secure authentication, capacity management, malware protection, technical vulnerability management, configuration management, data masking, DLP, monitoring, network security, web filtering.', topics: ['access_control', 'network_security', 'data_protection'] },
      ],
    },
    change_log: [
      { date: '2022-10-25', summary: 'Major revision: restructured from 14 control domains to 4 themes (organizational, people, physical, technological). Reduced from 114 to 93 controls. Added 11 new controls.' },
      { date: '2013-09-25', summary: 'Previous major revision aligned with Annex SL management system structure.' },
    ],
  },
  {
    name: 'SOC 2',
    full_name: 'SOC 2 Type II Trust Services Criteria',
    jurisdiction: 'International',
    reg_type: 'standard',
    description: 'AICPA auditing standard for service organizations, evaluating controls relevant to security, availability, processing integrity, confidentiality, and privacy.',
    effective_date: '2017-12-15',
    last_amended: '2022-10-01',
    source_url: 'https://www.aicpa.org/soc2',
    status: 'active',
    topics: ['information_security', 'availability', 'confidentiality', 'privacy', 'data_integrity'],
    requirements_json: {
      articles: [
        { id: 'CC1', title: 'Control Environment', summary: 'Organization demonstrates commitment to integrity and ethical values, exercises board oversight, establishes authority and responsibility structures.', topics: ['governance'] },
        { id: 'CC2', title: 'Communication and Information', summary: 'Organization uses relevant quality information and communicates internally about security objectives and responsibilities.', topics: ['governance', 'training'] },
        { id: 'CC3', title: 'Risk Assessment', summary: 'Organization specifies objectives, identifies and analyzes risks, and assesses potential for fraud.', topics: ['risk_management'] },
        { id: 'CC4', title: 'Monitoring Activities', summary: 'Organization selects, develops, and performs ongoing evaluations to ascertain whether controls are present and functioning.', topics: ['monitoring', 'audit'] },
        { id: 'CC5', title: 'Control Activities', summary: 'Organization selects and develops controls that mitigate risks, including technology general controls and logical access security.', topics: ['access_control', 'information_security'] },
        { id: 'CC6', title: 'Logical and Physical Access Controls', summary: 'Organization restricts logical and physical access to systems, manages credentials, prevents unauthorized access, and controls transmission of data.', topics: ['access_control', 'physical_security', 'data_protection'] },
        { id: 'CC7', title: 'System Operations', summary: 'Organization detects and monitors for anomalies, evaluates security events, and responds to identified incidents.', topics: ['incident_management', 'monitoring'] },
        { id: 'CC8', title: 'Change Management', summary: 'Organization manages changes to infrastructure, data, software, and procedures to meet security objectives.', topics: ['change_management'] },
        { id: 'CC9', title: 'Risk Mitigation', summary: 'Organization identifies and assesses risks from business partners and vendors and mitigates those risks.', topics: ['risk_management', 'vendor_management'] },
      ],
    },
    change_log: [
      { date: '2022-10-01', summary: 'Updated point of focus areas for cloud and hybrid environments.' },
      { date: '2017-12-15', summary: 'Revised Trust Services Criteria aligned with COSO 2013 framework.' },
    ],
  },
  {
    name: 'PCI DSS',
    full_name: 'Payment Card Industry Data Security Standard v4.0.1',
    jurisdiction: 'International',
    reg_type: 'standard',
    description: 'Security standard for organizations that handle branded credit cards from major card schemes. Mandates controls for cardholder data protection.',
    effective_date: '2024-04-01',
    last_amended: '2024-06-01',
    source_url: 'https://www.pcisecuritystandards.org/document_library/',
    status: 'active',
    topics: ['payment_security', 'data_protection', 'network_security', 'access_control', 'encryption'],
    requirements_json: {
      articles: [
        { id: 'R1', title: 'Network Security Controls', summary: 'Install and maintain network security controls to protect cardholder data environments.', topics: ['network_security'] },
        { id: 'R2', title: 'Secure Configurations', summary: 'Apply secure configurations to all system components to reduce vulnerabilities.', topics: ['configuration_management'] },
        { id: 'R3', title: 'Protect Stored Account Data', summary: 'Protect stored account data through encryption, truncation, masking, and hashing.', topics: ['data_protection', 'encryption'] },
        { id: 'R4', title: 'Protect Data in Transit', summary: 'Protect cardholder data with strong cryptography during transmission over open networks.', topics: ['encryption', 'data_protection'] },
        { id: 'R5', title: 'Malware Protection', summary: 'Protect all systems and networks from malicious software through anti-malware solutions.', topics: ['malware_protection'] },
        { id: 'R6', title: 'Secure Development', summary: 'Develop and maintain secure systems and software following secure development practices.', topics: ['secure_development'] },
        { id: 'R7', title: 'Restrict Access', summary: 'Restrict access to cardholder data by business need to know.', topics: ['access_control'] },
        { id: 'R8', title: 'User Identification', summary: 'Identify users and authenticate access to system components.', topics: ['access_control', 'identity_management'] },
        { id: 'R9', title: 'Physical Access', summary: 'Restrict physical access to cardholder data and systems.', topics: ['physical_security'] },
        { id: 'R10', title: 'Logging and Monitoring', summary: 'Log and monitor all access to system components and cardholder data.', topics: ['monitoring', 'audit'] },
        { id: 'R11', title: 'Security Testing', summary: 'Regularly test security systems and processes including vulnerability scans and penetration tests.', topics: ['vulnerability_management', 'testing'] },
        { id: 'R12', title: 'Security Policies', summary: 'Support information security with organizational policies and programs.', topics: ['governance', 'information_security'] },
      ],
    },
    change_log: [
      { date: '2024-06-01', summary: 'v4.0.1 minor revision with clarifications. No new requirements.' },
      { date: '2024-04-01', summary: 'v4.0 mandatory compliance date. New requirements for targeted risk analysis, phishing protection, and e-commerce skimming detection.' },
      { date: '2022-03-31', summary: 'v4.0 published. Major update with customized approach option for meeting security objectives.' },
    ],
  },
  {
    name: 'NIST CSF',
    full_name: 'NIST Cybersecurity Framework 2.0',
    jurisdiction: 'US-Federal',
    reg_type: 'framework',
    description: 'Voluntary framework providing organizations with guidance to manage and reduce cybersecurity risk. Widely adopted across public and private sectors.',
    effective_date: '2024-02-26',
    last_amended: null,
    source_url: 'https://www.nist.gov/cyberframework',
    status: 'active',
    topics: ['cybersecurity', 'risk_management', 'incident_management', 'governance'],
    requirements_json: {
      articles: [
        { id: 'GV', title: 'Govern', summary: 'Establish and monitor cybersecurity risk management strategy, expectations, and policy. New in CSF 2.0.', topics: ['governance', 'risk_management'] },
        { id: 'ID', title: 'Identify', summary: 'Understand organizational context, assets, risks, and improvement opportunities to manage cybersecurity risk.', topics: ['asset_management', 'risk_management'] },
        { id: 'PR', title: 'Protect', summary: 'Use safeguards to prevent or reduce cybersecurity risk including identity management, awareness training, data security, and platform security.', topics: ['access_control', 'data_protection', 'training'] },
        { id: 'DE', title: 'Detect', summary: 'Find and analyze possible cybersecurity attacks and compromises through continuous monitoring and analysis.', topics: ['monitoring', 'incident_management'] },
        { id: 'RS', title: 'Respond', summary: 'Take action regarding a detected cybersecurity incident through incident management, analysis, mitigation, and reporting.', topics: ['incident_management'] },
        { id: 'RC', title: 'Recover', summary: 'Restore assets and operations affected by a cybersecurity incident through recovery planning and communication.', topics: ['business_continuity', 'incident_management'] },
      ],
    },
    change_log: [
      { date: '2024-02-26', summary: 'CSF 2.0 released. Added Govern function, expanded supply chain risk management, improved guidance for all organization sizes.' },
      { date: '2018-04-16', summary: 'CSF 1.1 released with updates on self-assessment, supply chain, and authentication.' },
    ],
  },
  {
    name: 'NIST 800-53',
    full_name: 'NIST Special Publication 800-53 Rev. 5: Security and Privacy Controls',
    jurisdiction: 'US-Federal',
    reg_type: 'framework',
    description: 'Comprehensive catalog of security and privacy controls for federal information systems. Mandatory for US federal agencies, widely used as reference by private sector.',
    effective_date: '2020-09-23',
    last_amended: '2024-11-07',
    source_url: 'https://csrc.nist.gov/publications/detail/sp/800-53/rev-5/final',
    status: 'active',
    topics: ['information_security', 'privacy', 'access_control', 'risk_management', 'audit'],
    requirements_json: {
      articles: [
        { id: 'AC', title: 'Access Control', summary: 'Policies and mechanisms for controlling access to systems and data, including least privilege and separation of duties.', topics: ['access_control'] },
        { id: 'AU', title: 'Audit and Accountability', summary: 'Audit record generation, review, analysis, and reporting to support after-the-fact investigation of security incidents.', topics: ['audit', 'monitoring'] },
        { id: 'AT', title: 'Awareness and Training', summary: 'Security awareness training for personnel including role-based training for privileged users.', topics: ['training'] },
        { id: 'CM', title: 'Configuration Management', summary: 'Baseline configurations, configuration change control, and least functionality principles.', topics: ['configuration_management'] },
        { id: 'CP', title: 'Contingency Planning', summary: 'Plans for emergency response, backup operations, and post-disaster recovery.', topics: ['business_continuity'] },
        { id: 'IA', title: 'Identification and Authentication', summary: 'User identification and authentication mechanisms including multi-factor authentication.', topics: ['identity_management', 'access_control'] },
        { id: 'IR', title: 'Incident Response', summary: 'Incident response policy, procedures, training, testing, and handling capabilities.', topics: ['incident_management'] },
        { id: 'PE', title: 'Physical and Environmental', summary: 'Physical access authorizations, monitoring, visitor control, and environmental safeguards.', topics: ['physical_security'] },
        { id: 'PL', title: 'Planning', summary: 'Security and privacy planning including system security plans and rules of behavior.', topics: ['governance'] },
        { id: 'RA', title: 'Risk Assessment', summary: 'Security categorization, risk assessment, vulnerability monitoring and scanning.', topics: ['risk_management', 'vulnerability_management'] },
        { id: 'SC', title: 'System and Communications', summary: 'Boundary protection, cryptographic mechanisms, denial-of-service protection, and transmission confidentiality.', topics: ['network_security', 'encryption'] },
        { id: 'SI', title: 'System and Information Integrity', summary: 'Flaw remediation, malicious code protection, security alerts, software integrity verification.', topics: ['vulnerability_management', 'malware_protection'] },
      ],
    },
    change_log: [
      { date: '2024-11-07', summary: 'Minor update with new control enhancements for zero-trust architecture and supply chain risk.' },
      { date: '2020-09-23', summary: 'Rev. 5 published. Integrated privacy controls, removed control baselines to separate publication (800-53B).' },
    ],
  },

  // =========================================================================
  // US FEDERAL (6)
  // =========================================================================
  {
    name: 'HIPAA',
    full_name: 'Health Insurance Portability and Accountability Act',
    jurisdiction: 'US-Federal',
    reg_type: 'regulation',
    description: 'US federal law requiring protection of sensitive patient health information (PHI). Establishes national standards for electronic health care transactions.',
    effective_date: '1996-08-21',
    last_amended: '2024-12-28',
    source_url: 'https://www.hhs.gov/hipaa/index.html',
    status: 'active',
    topics: ['health_data', 'privacy', 'data_protection', 'breach_notification', 'access_control'],
    requirements_json: {
      articles: [
        { id: 'PR', title: 'Privacy Rule', summary: 'Establishes standards for the use and disclosure of PHI. Gives patients rights over their health information including the right to obtain a copy.', topics: ['privacy', 'health_data'] },
        { id: 'SR', title: 'Security Rule', summary: 'Sets standards for protecting ePHI through administrative, physical, and technical safeguards. Requires risk analysis and risk management.', topics: ['information_security', 'risk_management'] },
        { id: 'BNR', title: 'Breach Notification Rule', summary: 'Requires covered entities to notify affected individuals, HHS, and media (for large breaches) following a breach of unsecured PHI.', topics: ['breach_notification'] },
        { id: 'ER', title: 'Enforcement Rule', summary: 'Contains provisions for compliance, investigations, penalties for violations, and procedures for hearings.', topics: ['enforcement'] },
        { id: 'HR', title: 'HITECH Act Provisions', summary: 'Expanded HIPAA requirements to business associates, increased penalties, and promoted adoption of electronic health records.', topics: ['data_protection', 'enforcement'] },
      ],
    },
    change_log: [
      { date: '2024-12-28', summary: 'HIPAA Security Rule update proposed: mandatory MFA, encryption of ePHI at rest, network segmentation, vulnerability scanning every 6 months.' },
      { date: '2013-01-25', summary: 'HIPAA Omnibus Rule finalized. Extended requirements to business associates, modified breach notification standard.' },
      { date: '2009-02-17', summary: 'HITECH Act enacted as part of ARRA. Strengthened enforcement and expanded scope.' },
    ],
  },
  {
    name: 'SOX',
    full_name: 'Sarbanes-Oxley Act of 2002',
    jurisdiction: 'US-Federal',
    reg_type: 'regulation',
    description: 'US federal law mandating financial reporting accuracy and internal controls for public companies. Establishes requirements for corporate governance and auditing.',
    effective_date: '2002-07-30',
    last_amended: null,
    source_url: 'https://www.sec.gov/spotlight/sarbanes-oxley.htm',
    status: 'active',
    topics: ['financial_reporting', 'internal_controls', 'audit', 'governance', 'data_integrity'],
    requirements_json: {
      articles: [
        { id: 'S302', title: 'Section 302: Corporate Responsibility', summary: 'CEO and CFO must certify the accuracy of financial statements and effectiveness of internal controls over financial reporting.', topics: ['governance', 'financial_reporting'] },
        { id: 'S404', title: 'Section 404: Internal Controls Assessment', summary: 'Management must assess and report on the effectiveness of internal controls over financial reporting. External auditors must attest to this assessment.', topics: ['internal_controls', 'audit'] },
        { id: 'S409', title: 'Section 409: Real-Time Disclosure', summary: 'Companies must disclose material changes in financial condition or operations on a rapid and current basis.', topics: ['financial_reporting'] },
        { id: 'S802', title: 'Section 802: Document Retention', summary: 'Criminal penalties for altering, destroying, or concealing documents to obstruct investigations. Establishes retention requirements for audit work papers.', topics: ['data_retention', 'audit'] },
        { id: 'S906', title: 'Section 906: Criminal Penalties', summary: 'Criminal penalties for CEO/CFO who certify financial statements they know to be materially inaccurate.', topics: ['enforcement', 'governance'] },
      ],
    },
    change_log: [
      { date: '2002-07-30', summary: 'Enacted in response to Enron and WorldCom scandals. Established PCAOB and mandated internal controls for public companies.' },
    ],
  },
  {
    name: 'GLBA',
    full_name: 'Gramm-Leach-Bliley Act',
    jurisdiction: 'US-Federal',
    reg_type: 'regulation',
    description: 'US federal law requiring financial institutions to explain how they share and protect customers\' private financial information.',
    effective_date: '1999-11-12',
    last_amended: '2023-06-09',
    source_url: 'https://www.ftc.gov/legal-library/browse/statutes/gramm-leach-bliley-act',
    status: 'active',
    topics: ['financial_data', 'privacy', 'data_protection', 'information_security'],
    requirements_json: {
      articles: [
        { id: 'FPR', title: 'Financial Privacy Rule', summary: 'Requires financial institutions to provide privacy notices explaining data collection, sharing practices, and opt-out rights to consumers.', topics: ['privacy', 'transparency'] },
        { id: 'SR', title: 'Safeguards Rule', summary: 'Requires financial institutions to develop, implement, and maintain a comprehensive security program with administrative, technical, and physical safeguards.', topics: ['information_security', 'risk_management'] },
        { id: 'PP', title: 'Pretexting Protection', summary: 'Prohibits the use of false pretenses to obtain personal financial information from financial institutions.', topics: ['fraud_prevention'] },
      ],
    },
    change_log: [
      { date: '2023-06-09', summary: 'FTC finalized updated Safeguards Rule: mandatory MFA, encryption, access controls, incident response plans, annual penetration testing.' },
      { date: '1999-11-12', summary: 'Enacted to modernize financial services by allowing consolidation. Included consumer privacy protections.' },
    ],
  },
  {
    name: 'FERPA',
    full_name: 'Family Educational Rights and Privacy Act',
    jurisdiction: 'US-Federal',
    reg_type: 'regulation',
    description: 'US federal law protecting the privacy of student education records. Applies to all schools that receive federal funding.',
    effective_date: '1974-08-21',
    last_amended: '2012-01-03',
    source_url: 'https://www.ed.gov/ferpa',
    status: 'active',
    topics: ['education_data', 'privacy', 'data_protection', 'consent'],
    requirements_json: {
      articles: [
        { id: 'AR', title: 'Access Rights', summary: 'Parents and eligible students have the right to inspect and review education records maintained by the school.', topics: ['data_access', 'privacy'] },
        { id: 'AM', title: 'Amendment Rights', summary: 'Parents and eligible students have the right to request amendment of records they believe are inaccurate or misleading.', topics: ['data_accuracy'] },
        { id: 'CR', title: 'Consent Requirements', summary: 'Schools must generally obtain written consent before disclosing personally identifiable information from education records.', topics: ['consent', 'privacy'] },
        { id: 'DE', title: 'Directory Exceptions', summary: 'Schools may disclose directory information without consent but must give parents opportunity to opt out.', topics: ['privacy', 'transparency'] },
      ],
    },
    change_log: [
      { date: '2012-01-03', summary: 'Final regulations updating exceptions for audit/evaluation, expanded definition of education program.' },
      { date: '1974-08-21', summary: 'Original enactment protecting student education records.' },
    ],
  },
  {
    name: 'COPPA',
    full_name: 'Children\'s Online Privacy Protection Act',
    jurisdiction: 'US-Federal',
    reg_type: 'regulation',
    description: 'US federal law imposing requirements on operators of websites and online services directed to children under 13, or that knowingly collect personal information from children under 13.',
    effective_date: '2000-04-21',
    last_amended: '2024-04-22',
    source_url: 'https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule',
    status: 'active',
    topics: ['children_privacy', 'consent', 'data_collection', 'privacy'],
    requirements_json: {
      articles: [
        { id: 'PN', title: 'Privacy Notice', summary: 'Operators must post a clear and comprehensive privacy policy describing information practices for children\'s data.', topics: ['privacy', 'transparency'] },
        { id: 'PC', title: 'Parental Consent', summary: 'Operators must obtain verifiable parental consent before collecting, using, or disclosing personal information from children under 13.', topics: ['consent', 'children_privacy'] },
        { id: 'DR', title: 'Data Rights', summary: 'Parents can review, delete, and refuse further collection of their child\'s personal information.', topics: ['data_access', 'data_deletion'] },
        { id: 'DM', title: 'Data Minimization', summary: 'Operators may not condition a child\'s participation on providing more information than is reasonably necessary.', topics: ['data_minimization'] },
        { id: 'DS', title: 'Data Security', summary: 'Operators must maintain reasonable procedures to protect the confidentiality, security, and integrity of children\'s data.', topics: ['data_protection', 'information_security'] },
      ],
    },
    change_log: [
      { date: '2024-04-22', summary: 'FTC proposed major COPPA update: expanded definition of personal information, limits on targeted advertising to children, new data retention limits.' },
      { date: '2013-07-01', summary: 'Updated rule effective: expanded personal information definition to include persistent identifiers, photos, videos, and geolocation.' },
    ],
  },
  {
    name: 'FISMA',
    full_name: 'Federal Information Security Modernization Act of 2014',
    jurisdiction: 'US-Federal',
    reg_type: 'regulation',
    description: 'US federal law requiring federal agencies to develop, document, and implement information security programs for their information systems.',
    effective_date: '2014-12-18',
    last_amended: null,
    source_url: 'https://www.cisa.gov/topics/cyber-threats-and-advisories/federal-information-security-modernization-act',
    status: 'active',
    topics: ['information_security', 'risk_management', 'continuous_monitoring', 'incident_management'],
    requirements_json: {
      articles: [
        { id: 'SP', title: 'Security Programs', summary: 'Each federal agency must develop and maintain an agency-wide information security program covering all operations and assets.', topics: ['information_security', 'governance'] },
        { id: 'RA', title: 'Risk Assessments', summary: 'Agencies must perform periodic risk assessments to determine the security controls needed for information systems.', topics: ['risk_management'] },
        { id: 'CM', title: 'Continuous Monitoring', summary: 'Agencies must implement continuous monitoring strategies for their information systems and networks.', topics: ['continuous_monitoring', 'monitoring'] },
        { id: 'IR', title: 'Incident Reporting', summary: 'Agencies must report security incidents to CISA and implement incident response procedures.', topics: ['incident_management'] },
        { id: 'AR', title: 'Annual Reporting', summary: 'Agencies must submit annual reports on the effectiveness of their information security programs to OMB.', topics: ['audit', 'governance'] },
      ],
    },
    change_log: [
      { date: '2014-12-18', summary: 'FISMA 2014 modernized the original 2002 act. Shifted from periodic to continuous monitoring, clarified roles of DHS and OMB.' },
    ],
  },

  // =========================================================================
  // EU (4)
  // =========================================================================
  {
    name: 'GDPR',
    full_name: 'General Data Protection Regulation (EU) 2016/679',
    jurisdiction: 'EU',
    reg_type: 'regulation',
    description: 'EU regulation on data protection and privacy for all individuals within the EU and EEA. Sets strict rules for data processing, consent, and cross-border data transfers.',
    effective_date: '2018-05-25',
    last_amended: null,
    source_url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj',
    status: 'active',
    topics: ['privacy', 'data_protection', 'consent', 'breach_notification', 'data_transfer', 'data_subject_rights'],
    requirements_json: {
      articles: [
        { id: 'Art.5', title: 'Principles of Processing', summary: 'Personal data must be processed lawfully, fairly, transparently, for specified purposes, minimized, accurate, stored limitedly, and secured.', topics: ['data_protection', 'data_minimization'] },
        { id: 'Art.6', title: 'Lawfulness of Processing', summary: 'Processing is lawful only with consent, contract necessity, legal obligation, vital interests, public task, or legitimate interests.', topics: ['consent', 'data_protection'] },
        { id: 'Art.13-14', title: 'Transparency Obligations', summary: 'Controllers must provide detailed information to data subjects about processing purposes, legal basis, retention periods, and rights at the time of data collection.', topics: ['transparency', 'privacy'] },
        { id: 'Art.15-22', title: 'Data Subject Rights', summary: 'Rights of access, rectification, erasure (right to be forgotten), restriction, data portability, objection, and protection against automated decision-making.', topics: ['data_subject_rights', 'data_access', 'data_deletion'] },
        { id: 'Art.25', title: 'Data Protection by Design', summary: 'Controllers must implement appropriate technical and organizational measures to integrate data protection into processing activities.', topics: ['privacy_by_design', 'data_protection'] },
        { id: 'Art.28', title: 'Processor Requirements', summary: 'Controllers must only use processors providing sufficient guarantees. Processing must be governed by a contract specifying obligations.', topics: ['vendor_management', 'data_protection'] },
        { id: 'Art.32', title: 'Security of Processing', summary: 'Controllers and processors must implement appropriate technical and organizational measures to ensure security appropriate to the risk.', topics: ['information_security', 'risk_management'] },
        { id: 'Art.33-34', title: 'Breach Notification', summary: 'Controllers must notify supervisory authority within 72 hours of becoming aware of a personal data breach. Must notify affected individuals if high risk.', topics: ['breach_notification', 'incident_management'] },
        { id: 'Art.35', title: 'Data Protection Impact Assessment', summary: 'Required for processing likely to result in high risk to rights and freedoms, including systematic monitoring and large-scale processing of special categories.', topics: ['risk_management', 'privacy'] },
        { id: 'Art.44-49', title: 'International Transfers', summary: 'Personal data transfers outside EEA require adequacy decisions, appropriate safeguards (SCCs, BCRs), or specific derogations.', topics: ['data_transfer'] },
        { id: 'Art.83', title: 'Administrative Fines', summary: 'Fines up to 20 million EUR or 4% of annual worldwide turnover for the most serious violations.', topics: ['enforcement'] },
      ],
    },
    change_log: [
      { date: '2018-05-25', summary: 'GDPR entered into force, replacing the 1995 Data Protection Directive. Introduced extraterritorial scope, mandatory DPOs, and significantly increased fines.' },
    ],
  },
  {
    name: 'ePrivacy Directive',
    full_name: 'Directive 2002/58/EC (ePrivacy Directive)',
    jurisdiction: 'EU',
    reg_type: 'regulation',
    description: 'EU directive on privacy and electronic communications. Covers cookies, direct marketing, confidentiality of communications, and traffic data.',
    effective_date: '2002-07-31',
    last_amended: '2009-11-25',
    source_url: 'https://eur-lex.europa.eu/eli/dir/2002/58/oj',
    status: 'active',
    topics: ['privacy', 'cookies', 'electronic_communications', 'direct_marketing', 'consent'],
    requirements_json: {
      articles: [
        { id: 'Art.5', title: 'Confidentiality of Communications', summary: 'Member states must ensure confidentiality of communications and prohibit listening, tapping, storage, or surveillance without user consent.', topics: ['privacy', 'electronic_communications'] },
        { id: 'Art.5(3)', title: 'Cookies and Similar Technologies', summary: 'Storing information or gaining access to information stored on user terminals requires informed consent (cookie consent requirement).', topics: ['cookies', 'consent'] },
        { id: 'Art.6', title: 'Traffic Data', summary: 'Traffic data must be erased or anonymized when no longer needed for transmission, unless consent is given for value-added services.', topics: ['data_retention', 'privacy'] },
        { id: 'Art.13', title: 'Unsolicited Communications', summary: 'Direct marketing by electronic mail requires prior consent (opt-in). Existing customer exception for similar products with opt-out.', topics: ['direct_marketing', 'consent'] },
      ],
    },
    change_log: [
      { date: '2009-11-25', summary: 'Amended by Directive 2009/136/EC to require opt-in consent for cookies.' },
      { date: '2002-07-31', summary: 'Original ePrivacy Directive adopted alongside GDPR predecessor.' },
    ],
  },
  {
    name: 'NIS2 Directive',
    full_name: 'Directive (EU) 2022/2555 on Network and Information Security',
    jurisdiction: 'EU',
    reg_type: 'regulation',
    description: 'EU directive establishing cybersecurity obligations for essential and important entities across critical sectors. Expands scope significantly from NIS1.',
    effective_date: '2024-10-18',
    last_amended: null,
    source_url: 'https://eur-lex.europa.eu/eli/dir/2022/2555/oj',
    status: 'active',
    topics: ['cybersecurity', 'incident_management', 'risk_management', 'supply_chain', 'critical_infrastructure'],
    requirements_json: {
      articles: [
        { id: 'Art.20', title: 'Governance', summary: 'Management bodies must approve and oversee cybersecurity risk management measures. Members must undergo cybersecurity training.', topics: ['governance', 'training'] },
        { id: 'Art.21', title: 'Risk Management Measures', summary: 'Entities must implement appropriate technical, operational, and organizational measures including incident handling, business continuity, supply chain security, encryption, and access control.', topics: ['risk_management', 'information_security'] },
        { id: 'Art.23', title: 'Incident Reporting', summary: 'Significant incidents must be reported to CSIRT/authority: early warning within 24 hours, incident notification within 72 hours, final report within one month.', topics: ['incident_management', 'breach_notification'] },
        { id: 'Art.28', title: 'Registries and DNS', summary: 'TLD registries and DNS service providers must ensure accuracy and integrity of domain name registration data.', topics: ['data_integrity'] },
        { id: 'Art.34', title: 'Enforcement and Fines', summary: 'Essential entities: fines up to 10M EUR or 2% of worldwide turnover. Important entities: up to 7M EUR or 1.4% of turnover.', topics: ['enforcement'] },
      ],
    },
    change_log: [
      { date: '2024-10-18', summary: 'NIS2 transposition deadline. Member states must implement into national law.' },
      { date: '2023-01-16', summary: 'NIS2 entered into force, replacing NIS1. Expanded sectors from 7 to 18, introduced size-cap threshold.' },
    ],
  },
  {
    name: 'DORA',
    full_name: 'Digital Operational Resilience Act (EU) 2022/2554',
    jurisdiction: 'EU',
    reg_type: 'regulation',
    description: 'EU regulation on digital operational resilience for the financial sector. Harmonizes ICT risk management, incident reporting, and third-party risk rules across EU financial entities.',
    effective_date: '2025-01-17',
    last_amended: null,
    source_url: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
    status: 'active',
    topics: ['operational_resilience', 'financial_services', 'ict_risk', 'incident_management', 'vendor_management'],
    requirements_json: {
      articles: [
        { id: 'Ch.II', title: 'ICT Risk Management', summary: 'Financial entities must establish comprehensive ICT risk management frameworks including identification, protection, detection, response, and recovery capabilities.', topics: ['risk_management', 'information_security'] },
        { id: 'Ch.III', title: 'ICT Incident Management', summary: 'Classification and reporting of major ICT-related incidents. Major incidents must be reported to competent authorities.', topics: ['incident_management'] },
        { id: 'Ch.IV', title: 'Digital Operational Resilience Testing', summary: 'Regular testing of ICT systems including vulnerability assessments and advanced threat-led penetration testing (TLPT) for significant entities.', topics: ['testing', 'vulnerability_management'] },
        { id: 'Ch.V', title: 'Third-Party Risk Management', summary: 'Requirements for managing ICT third-party service providers including contractual provisions, exit strategies, and oversight of critical providers.', topics: ['vendor_management'] },
        { id: 'Ch.VI', title: 'Information Sharing', summary: 'Framework for voluntary sharing of cyber threat intelligence and information among financial entities.', topics: ['threat_intelligence'] },
      ],
    },
    change_log: [
      { date: '2025-01-17', summary: 'DORA became applicable. Financial entities must comply with all requirements.' },
      { date: '2023-01-16', summary: 'DORA entered into force with 24-month implementation period.' },
    ],
  },

  // =========================================================================
  // US STATE PRIVACY (8)
  // =========================================================================
  {
    name: 'CCPA/CPRA',
    full_name: 'California Consumer Privacy Act / California Privacy Rights Act',
    jurisdiction: 'US-CA',
    reg_type: 'regulation',
    description: 'California\'s comprehensive consumer privacy law granting residents rights over their personal information and imposing obligations on businesses that collect or sell personal data.',
    effective_date: '2020-01-01',
    last_amended: '2023-01-01',
    source_url: 'https://oag.ca.gov/privacy/ccpa',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection', 'consent', 'data_sale'],
    requirements_json: {
      articles: [
        { id: '1798.100', title: 'Right to Know', summary: 'Consumers have the right to know what personal information is collected, used, shared, or sold, and to request disclosure of specific pieces.', topics: ['data_access', 'transparency'] },
        { id: '1798.105', title: 'Right to Delete', summary: 'Consumers can request deletion of personal information collected from them, with certain exceptions.', topics: ['data_deletion'] },
        { id: '1798.106', title: 'Right to Correct', summary: 'Consumers can request correction of inaccurate personal information held by a business. Added by CPRA.', topics: ['data_accuracy'] },
        { id: '1798.110', title: 'Disclosure Categories', summary: 'Businesses must disclose categories of personal information collected, sources, purposes, and categories of third parties with whom information is shared.', topics: ['transparency'] },
        { id: '1798.120', title: 'Right to Opt-Out', summary: 'Consumers can opt out of the sale or sharing of their personal information. Must provide "Do Not Sell or Share My Personal Information" link.', topics: ['consent', 'data_sale'] },
        { id: '1798.121', title: 'Sensitive Personal Information', summary: 'Consumers can limit the use and disclosure of sensitive personal information to what is necessary for performing services. Added by CPRA.', topics: ['data_protection', 'consent'] },
        { id: '1798.135', title: 'Opt-Out Methods', summary: 'Businesses must provide clear methods for consumers to opt out, including recognizing opt-out preference signals.', topics: ['consent'] },
        { id: '1798.185', title: 'CPPA Enforcement', summary: 'California Privacy Protection Agency empowered to implement and enforce the law. Can levy administrative fines up to $7,500 per intentional violation.', topics: ['enforcement'] },
      ],
    },
    change_log: [
      { date: '2023-01-01', summary: 'CPRA amendments took effect. Created CPPA, added rights to correct and limit sensitive data, established data minimization principles.' },
      { date: '2020-01-01', summary: 'CCPA became operative. First comprehensive state privacy law in the US.' },
    ],
  },
  {
    name: 'VCDPA',
    full_name: 'Virginia Consumer Data Protection Act',
    jurisdiction: 'US-VA',
    reg_type: 'regulation',
    description: 'Virginia\'s comprehensive consumer data protection law providing residents with rights over personal data and imposing controller and processor obligations.',
    effective_date: '2023-01-01',
    last_amended: null,
    source_url: 'https://law.lis.virginia.gov/vacodefull/title59.1/chapter53/',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection', 'consent'],
    requirements_json: {
      articles: [
        { id: 'S59.1-578', title: 'Consumer Rights', summary: 'Right to access, correct, delete, obtain a copy of personal data, and opt out of targeted advertising, sale of data, and profiling.', topics: ['data_subject_rights', 'data_access'] },
        { id: 'S59.1-579', title: 'Controller Responsibilities', summary: 'Limit collection to what is adequate and relevant, implement security practices, obtain consent for sensitive data processing, conduct data protection assessments.', topics: ['data_minimization', 'information_security'] },
        { id: 'S59.1-580', title: 'Processor Obligations', summary: 'Processors must assist controllers with data subject requests, security, breach notification, and data protection assessments.', topics: ['vendor_management', 'data_protection'] },
      ],
    },
    change_log: [
      { date: '2023-01-01', summary: 'VCDPA became effective. Second comprehensive state privacy law in the US after CCPA.' },
    ],
  },
  {
    name: 'CPA',
    full_name: 'Colorado Privacy Act',
    jurisdiction: 'US-CO',
    reg_type: 'regulation',
    description: 'Colorado\'s comprehensive privacy law providing consumers with rights over personal data. Enforced by the Colorado Attorney General.',
    effective_date: '2023-07-01',
    last_amended: null,
    source_url: 'https://coag.gov/resources/colorado-privacy-act/',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection', 'consent'],
    requirements_json: {
      articles: [
        { id: 'S6-1-1303', title: 'Consumer Rights', summary: 'Right to access, correct, delete, obtain portable copy, and opt out of targeted advertising, sale, and profiling.', topics: ['data_subject_rights'] },
        { id: 'S6-1-1304', title: 'Controller Duties', summary: 'Transparency, purpose limitation, data minimization, reasonable security, non-discrimination, and consent for sensitive data.', topics: ['data_protection', 'data_minimization'] },
        { id: 'S6-1-1305', title: 'Data Protection Assessments', summary: 'Required for targeted advertising, sale of data, profiling with risk of harm, sensitive data processing, and processing presenting heightened risk.', topics: ['risk_management', 'privacy'] },
        { id: 'UPP', title: 'Universal Opt-Out', summary: 'Controllers must recognize universal opt-out mechanisms (like Global Privacy Control) by July 2024.', topics: ['consent'] },
      ],
    },
    change_log: [
      { date: '2023-07-01', summary: 'CPA became effective. First state to require recognition of universal opt-out mechanisms.' },
    ],
  },
  {
    name: 'CTDPA',
    full_name: 'Connecticut Data Privacy Act',
    jurisdiction: 'US-CT',
    reg_type: 'regulation',
    description: 'Connecticut\'s comprehensive data privacy law providing consumers with data rights and requiring controllers to implement privacy protections.',
    effective_date: '2023-07-01',
    last_amended: null,
    source_url: 'https://www.cga.ct.gov/asp/cgabillstatus/cgabillstatus.asp?selBillType=Bill&which_year=2022&bill_num=6',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection', 'consent'],
    requirements_json: {
      articles: [
        { id: 'S1', title: 'Consumer Rights', summary: 'Right to access, correct, delete, obtain portable data, and opt out of targeted advertising, sale of data, and profiling.', topics: ['data_subject_rights'] },
        { id: 'S2', title: 'Controller Obligations', summary: 'Purpose limitation, data minimization, reasonable security, transparent privacy notices, and consent for sensitive data processing.', topics: ['data_protection', 'data_minimization'] },
        { id: 'S3', title: 'Opt-Out Signals', summary: 'Controllers must recognize universal opt-out signals by January 2025.', topics: ['consent'] },
      ],
    },
    change_log: [
      { date: '2023-07-01', summary: 'CTDPA became effective alongside the Colorado Privacy Act.' },
    ],
  },
  {
    name: 'UCPA',
    full_name: 'Utah Consumer Privacy Act',
    jurisdiction: 'US-UT',
    reg_type: 'regulation',
    description: 'Utah\'s consumer privacy law with a business-friendly approach, providing fewer consumer rights compared to other state privacy laws.',
    effective_date: '2023-12-31',
    last_amended: null,
    source_url: 'https://le.utah.gov/~2022/bills/static/SB0227.html',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection'],
    requirements_json: {
      articles: [
        { id: 'S13-61-201', title: 'Consumer Rights', summary: 'Right to access, delete personal data, and opt out of targeted advertising and sale of personal data. No right to correct.', topics: ['data_subject_rights'] },
        { id: 'S13-61-302', title: 'Controller Duties', summary: 'Provide privacy notice, maintain reasonable security, obtain consent for processing sensitive data.', topics: ['data_protection', 'transparency'] },
      ],
    },
    change_log: [
      { date: '2023-12-31', summary: 'UCPA became effective. Most business-friendly of the initial state privacy laws.' },
    ],
  },
  {
    name: 'TDPSA',
    full_name: 'Texas Data Privacy and Security Act',
    jurisdiction: 'US-TX',
    reg_type: 'regulation',
    description: 'Texas comprehensive data privacy law applying to entities conducting business in Texas or producing products consumed by Texas residents.',
    effective_date: '2024-07-01',
    last_amended: null,
    source_url: 'https://capitol.texas.gov/tlodocs/88R/billtext/html/HB04518F.HTM',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection', 'consent'],
    requirements_json: {
      articles: [
        { id: 'S541.101', title: 'Consumer Rights', summary: 'Right to access, correct, delete, and obtain portable copy of personal data. Right to opt out of targeted advertising, data sale, and profiling.', topics: ['data_subject_rights'] },
        { id: 'S541.102', title: 'Controller Responsibilities', summary: 'Limit collection, implement reasonable security, provide transparent privacy notice, obtain consent for sensitive data, and conduct data protection assessments.', topics: ['data_protection', 'data_minimization'] },
        { id: 'S541.103', title: 'Small Business Exception', summary: 'Small businesses have relaxed requirements for data processing but must still obtain consent for selling sensitive personal data.', topics: ['privacy'] },
      ],
    },
    change_log: [
      { date: '2024-07-01', summary: 'TDPSA became effective. Notably applies to all businesses regardless of revenue, with small business accommodations.' },
    ],
  },
  {
    name: 'ICDPA',
    full_name: 'Iowa Consumer Data Protection Act',
    jurisdiction: 'US-IA',
    reg_type: 'regulation',
    description: 'Iowa\'s consumer data protection law with a narrower scope and fewer consumer rights, modeled on the Utah approach.',
    effective_date: '2025-01-01',
    last_amended: null,
    source_url: 'https://www.legis.iowa.gov/legislation/BillBook?ba=SF262&ga=90',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection'],
    requirements_json: {
      articles: [
        { id: 'S715D.3', title: 'Consumer Rights', summary: 'Right to access, delete, and obtain portable copy of personal data. Right to opt out of targeted advertising and sale of data. No right to correct.', topics: ['data_subject_rights'] },
        { id: 'S715D.4', title: 'Controller Requirements', summary: 'Provide reasonably accessible privacy notice, maintain reasonable security, obtain consent for sensitive data processing.', topics: ['data_protection', 'transparency'] },
      ],
    },
    change_log: [
      { date: '2025-01-01', summary: 'ICDPA became effective. Provides 90-day cure period for violations before enforcement action.' },
    ],
  },
  {
    name: 'OCPA',
    full_name: 'Oregon Consumer Privacy Act',
    jurisdiction: 'US-OR',
    reg_type: 'regulation',
    description: 'Oregon\'s comprehensive consumer privacy law with broad applicability and strong consumer protections including rights over de-identified data.',
    effective_date: '2024-07-01',
    last_amended: null,
    source_url: 'https://olis.oregonlegislature.gov/liz/2023R1/Measures/Overview/SB619',
    status: 'active',
    topics: ['privacy', 'data_subject_rights', 'data_protection', 'consent'],
    requirements_json: {
      articles: [
        { id: 'S1', title: 'Consumer Rights', summary: 'Right to access, correct, delete, obtain portable data, opt out of targeted advertising, sale of data, and profiling. Includes right to know list of third-party recipients.', topics: ['data_subject_rights', 'transparency'] },
        { id: 'S2', title: 'Controller Responsibilities', summary: 'Purpose limitation, data minimization, reasonable security, transparent privacy notice, consent for sensitive data including precise geolocation.', topics: ['data_protection', 'data_minimization'] },
        { id: 'S3', title: 'Non-Profit Coverage', summary: 'Uniquely includes non-profit organizations in scope starting July 2025, unlike most other state privacy laws.', topics: ['privacy'] },
      ],
    },
    change_log: [
      { date: '2024-07-01', summary: 'OCPA became effective for for-profit entities. Non-profit coverage begins July 2025.' },
    ],
  },

  // =========================================================================
  // GLOBAL (7)
  // =========================================================================
  {
    name: 'UK DPA 2018',
    full_name: 'UK Data Protection Act 2018',
    jurisdiction: 'UK',
    reg_type: 'regulation',
    description: 'UK\'s implementation of GDPR principles into domestic law. Supplements the UK GDPR post-Brexit and provides additional provisions for law enforcement and intelligence services.',
    effective_date: '2018-05-25',
    last_amended: '2024-10-25',
    source_url: 'https://www.legislation.gov.uk/ukpga/2018/12/contents',
    status: 'active',
    topics: ['privacy', 'data_protection', 'data_subject_rights', 'breach_notification'],
    requirements_json: {
      articles: [
        { id: 'Part2', title: 'General Processing (UK GDPR)', summary: 'Mirrors GDPR principles for general data processing: lawfulness, fairness, transparency, purpose limitation, data minimization, accuracy, storage limitation, security.', topics: ['data_protection', 'privacy'] },
        { id: 'Part3', title: 'Law Enforcement Processing', summary: 'Specific rules for processing by competent authorities for criminal law enforcement purposes. Implements the LED (Law Enforcement Directive).', topics: ['law_enforcement', 'privacy'] },
        { id: 'Part4', title: 'Intelligence Services', summary: 'Data protection rules specific to UK intelligence services with national security exemptions.', topics: ['national_security', 'privacy'] },
        { id: 'S155', title: 'Penalty Notices', summary: 'ICO can issue penalty notices up to the higher maximum (17.5M GBP or 4% of worldwide turnover) for the most serious infringements.', topics: ['enforcement'] },
      ],
    },
    change_log: [
      { date: '2024-10-25', summary: 'Data Protection and Digital Information Act received Royal Assent, amending DPA 2018 with new legitimate interest provisions and reduced compliance burden for researchers.' },
      { date: '2021-01-01', summary: 'Post-Brexit: UK GDPR came into effect as retained EU law. DPA 2018 supplements it domestically.' },
    ],
  },
  {
    name: 'PIPEDA',
    full_name: 'Personal Information Protection and Electronic Documents Act',
    jurisdiction: 'Canada',
    reg_type: 'regulation',
    description: 'Canada\'s federal privacy law governing how private-sector organizations collect, use, and disclose personal information in the course of commercial activities.',
    effective_date: '2004-01-01',
    last_amended: '2023-06-22',
    source_url: 'https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/',
    status: 'active',
    topics: ['privacy', 'consent', 'data_protection', 'breach_notification'],
    requirements_json: {
      articles: [
        { id: 'P4.1', title: 'Accountability', summary: 'Organization is responsible for personal information under its control and must designate a privacy officer accountable for compliance.', topics: ['governance', 'privacy'] },
        { id: 'P4.3', title: 'Consent', summary: 'Knowledge and consent of the individual are required for collection, use, or disclosure. Consent must be meaningful and can be express or implied.', topics: ['consent'] },
        { id: 'P4.4', title: 'Limiting Collection', summary: 'Collection must be limited to what is necessary for identified purposes. Information must be collected by fair and lawful means.', topics: ['data_minimization'] },
        { id: 'P4.5', title: 'Limiting Use, Disclosure, Retention', summary: 'Personal information shall not be used or disclosed for purposes other than those for which it was collected, except with consent or as required by law.', topics: ['data_protection'] },
        { id: 'P4.7', title: 'Safeguards', summary: 'Personal information must be protected by security safeguards appropriate to the sensitivity of the information.', topics: ['information_security'] },
        { id: 'BN', title: 'Breach Notification', summary: 'Organizations must report breaches of security safeguards to the Privacy Commissioner and notify affected individuals if breach creates a real risk of significant harm.', topics: ['breach_notification'] },
      ],
    },
    change_log: [
      { date: '2023-06-22', summary: 'Bill C-27 (Digital Charter Implementation Act) introduced to replace PIPEDA with the Consumer Privacy Protection Act. Still pending as of 2025.' },
      { date: '2018-11-01', summary: 'Mandatory breach reporting and record-keeping requirements came into force.' },
    ],
  },
  {
    name: 'LGPD',
    full_name: 'Lei Geral de Protecao de Dados Pessoais',
    jurisdiction: 'Brazil',
    reg_type: 'regulation',
    description: 'Brazil\'s general data protection law, modeled on the GDPR. Applies to any data processing carried out in Brazil, regardless of where the processor is located.',
    effective_date: '2020-09-18',
    last_amended: null,
    source_url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
    status: 'active',
    topics: ['privacy', 'data_protection', 'consent', 'data_subject_rights', 'data_transfer'],
    requirements_json: {
      articles: [
        { id: 'Art.6', title: 'Processing Principles', summary: 'Processing must follow principles of purpose, adequacy, necessity, free access, data quality, transparency, security, prevention, non-discrimination, and accountability.', topics: ['data_protection'] },
        { id: 'Art.7', title: 'Legal Bases', summary: 'Ten legal bases for processing including consent, legal obligation, public policy, research, contract, exercise of rights, life protection, health protection, and legitimate interest.', topics: ['consent', 'data_protection'] },
        { id: 'Art.18', title: 'Data Subject Rights', summary: 'Rights to confirmation, access, correction, anonymization, portability, deletion, information on sharing, consent revocation, and complaint to ANPD.', topics: ['data_subject_rights'] },
        { id: 'Art.33', title: 'International Transfers', summary: 'International transfers allowed to countries with adequate level, with appropriate safeguards, or with specific consent of the data subject.', topics: ['data_transfer'] },
        { id: 'Art.52', title: 'Administrative Sanctions', summary: 'ANPD can impose fines of up to 2% of revenue in Brazil, capped at 50 million BRL per infraction, plus daily fines.', topics: ['enforcement'] },
      ],
    },
    change_log: [
      { date: '2020-09-18', summary: 'LGPD became effective (delayed from original August 2020 date). Administrative sanctions enforceable from August 2021.' },
    ],
  },
  {
    name: 'Australia Privacy Act',
    full_name: 'Privacy Act 1988 (Cth) with Australian Privacy Principles',
    jurisdiction: 'Australia',
    reg_type: 'regulation',
    description: 'Australia\'s primary privacy legislation governing the handling of personal information by federal government agencies and private sector organizations with annual turnover over AUD 3 million.',
    effective_date: '1989-01-01',
    last_amended: '2024-12-10',
    source_url: 'https://www.legislation.gov.au/C2004A03712/latest/text',
    status: 'active',
    topics: ['privacy', 'data_protection', 'consent', 'breach_notification', 'data_subject_rights'],
    requirements_json: {
      articles: [
        { id: 'APP1', title: 'Open and Transparent Management', summary: 'Entities must manage personal information in an open and transparent way, maintaining a privacy policy.', topics: ['transparency', 'governance'] },
        { id: 'APP3', title: 'Collection of Personal Information', summary: 'Only collect personal information that is reasonably necessary for functions or activities. Must collect by lawful and fair means.', topics: ['data_minimization'] },
        { id: 'APP6', title: 'Use or Disclosure', summary: 'Personal information may only be used or disclosed for the primary purpose of collection or a reasonably expected secondary purpose.', topics: ['data_protection'] },
        { id: 'APP8', title: 'Cross-Border Disclosure', summary: 'Before disclosing personal information overseas, entities must take reasonable steps to ensure the recipient complies with Australian Privacy Principles.', topics: ['data_transfer'] },
        { id: 'APP11', title: 'Security of Personal Information', summary: 'Entities must take reasonable steps to protect personal information from misuse, interference, loss, and unauthorized access.', topics: ['information_security'] },
        { id: 'NDB', title: 'Notifiable Data Breaches', summary: 'Mandatory notification to the OAIC and affected individuals for eligible data breaches likely to result in serious harm.', topics: ['breach_notification'] },
      ],
    },
    change_log: [
      { date: '2024-12-10', summary: 'Privacy and Other Legislation Amendment Bill 2024 passed. Introduced children\'s privacy code, new enforcement powers, and statutory tort for serious privacy invasions.' },
      { date: '2022-12-12', summary: 'Penalty increase: maximum penalties raised to AUD 50M, three times the benefit obtained, or 30% of adjusted turnover.' },
      { date: '2018-02-22', summary: 'Notifiable Data Breaches scheme commenced, requiring mandatory breach reporting.' },
    ],
  },
  {
    name: 'APPI',
    full_name: 'Act on the Protection of Personal Information',
    jurisdiction: 'Japan',
    reg_type: 'regulation',
    description: 'Japan\'s primary data protection law governing collection, use, and transfer of personal information by business operators.',
    effective_date: '2005-04-01',
    last_amended: '2022-04-01',
    source_url: 'https://www.ppc.go.jp/en/legal/',
    status: 'active',
    topics: ['privacy', 'data_protection', 'consent', 'data_transfer'],
    requirements_json: {
      articles: [
        { id: 'S17', title: 'Proper Acquisition', summary: 'Personal information must not be acquired by deception or other improper means. Sensitive personal information requires prior consent.', topics: ['consent', 'data_protection'] },
        { id: 'S18', title: 'Notice of Purpose', summary: 'Purpose of use must be specified as precisely as possible and publicly announced or directly notified to the individual.', topics: ['transparency'] },
        { id: 'S23', title: 'Restriction on Third-Party Provision', summary: 'Prior consent required for providing personal data to third parties, except for entrustment, business succession, or joint use.', topics: ['consent', 'data_protection'] },
        { id: 'S24', title: 'Cross-Border Transfer', summary: 'Prior consent required for transferring personal data to a third party in a foreign country, unless the country ensures equivalent protection or appropriate safeguards exist.', topics: ['data_transfer'] },
        { id: 'S26', title: 'Breach Notification', summary: 'Notification to the PPC and affected individuals required for breaches involving sensitive data, large volume, or data accessed for wrongful purpose.', topics: ['breach_notification'] },
        { id: 'S33', title: 'Individual Rights', summary: 'Individuals can request disclosure, correction, cessation of use, and deletion of their retained personal data.', topics: ['data_subject_rights'] },
      ],
    },
    change_log: [
      { date: '2022-04-01', summary: 'Major amendments effective: mandatory breach notification, expanded individual rights, new restrictions on improper use, increased penalties, pseudonymous data framework.' },
      { date: '2019-01-23', summary: 'EU adequacy decision granted to Japan, enabling free data flows between EU and Japan.' },
    ],
  },
  {
    name: 'PDPA',
    full_name: 'Personal Data Protection Act 2012',
    jurisdiction: 'Singapore',
    reg_type: 'regulation',
    description: 'Singapore\'s data protection law governing the collection, use, disclosure, and care of personal data by organizations in the private sector.',
    effective_date: '2014-07-02',
    last_amended: '2021-02-01',
    source_url: 'https://www.pdpc.gov.sg/overview-of-pdpa/the-legislation/personal-data-protection-act',
    status: 'active',
    topics: ['privacy', 'data_protection', 'consent', 'breach_notification', 'do_not_call'],
    requirements_json: {
      articles: [
        { id: 'S13', title: 'Consent Obligation', summary: 'Organizations must obtain consent before collecting, using, or disclosing personal data, unless exceptions apply. Deemed consent provisions available.', topics: ['consent'] },
        { id: 'S18', title: 'Purpose Limitation', summary: 'Personal data collected may only be used for purposes a reasonable person would consider appropriate and that the individual has been informed of.', topics: ['data_protection'] },
        { id: 'S24', title: 'Protection Obligation', summary: 'Organizations must protect personal data in their possession with reasonable security arrangements to prevent unauthorized access, collection, use, disclosure, or similar risks.', topics: ['information_security'] },
        { id: 'S26B', title: 'Data Breach Notification', summary: 'Organizations must notify the PDPC and affected individuals of notifiable data breaches that result in or are likely to result in significant harm. Assessment must be done within 30 days.', topics: ['breach_notification'] },
        { id: 'S26D', title: 'Data Portability', summary: 'Individuals may request organizations to transmit their data to another organization in a commonly used machine-readable format.', topics: ['data_subject_rights'] },
      ],
    },
    change_log: [
      { date: '2021-02-01', summary: 'Major amendments effective: mandatory breach notification, data portability right, increased financial penalties (up to 10% of annual turnover), deemed consent provisions, legitimate interests exception.' },
      { date: '2014-07-02', summary: 'Main data protection provisions of PDPA came into effect.' },
    ],
  },
  {
    name: 'POPIA',
    full_name: 'Protection of Personal Information Act',
    jurisdiction: 'South Africa',
    reg_type: 'regulation',
    description: 'South Africa\'s data protection law promoting the protection of personal information processed by public and private bodies. Closely modeled on GDPR principles.',
    effective_date: '2021-07-01',
    last_amended: null,
    source_url: 'https://www.justice.gov.za/inforeg/',
    status: 'active',
    topics: ['privacy', 'data_protection', 'consent', 'data_subject_rights', 'data_transfer'],
    requirements_json: {
      articles: [
        { id: 'S9', title: 'Processing Conditions', summary: 'Eight conditions for lawful processing: accountability, processing limitation, purpose specification, further processing limitation, information quality, openness, security safeguards, and data subject participation.', topics: ['data_protection', 'governance'] },
        { id: 'S11', title: 'Consent and Justification', summary: 'Processing must be justified by consent, contract necessity, legal obligation, protection of legitimate interest, public law duty, or legitimate interest of the responsible party.', topics: ['consent'] },
        { id: 'S18', title: 'Notification to Data Subject', summary: 'Responsible parties must notify data subjects of the collection of personal information including purpose, recipients, and rights available.', topics: ['transparency'] },
        { id: 'S19', title: 'Security Measures', summary: 'Responsible parties must secure the integrity and confidentiality of personal information with appropriate, reasonable technical and organizational measures.', topics: ['information_security'] },
        { id: 'S22', title: 'Security Compromises', summary: 'Where reasonable grounds exist to believe personal information has been accessed by unauthorized persons, the responsible party must notify the Information Regulator and the data subject.', topics: ['breach_notification'] },
        { id: 'S72', title: 'Transborder Information Flows', summary: 'Personal information may only be transferred to a foreign country if the recipient is subject to a law or binding agreement providing an adequate level of protection.', topics: ['data_transfer'] },
      ],
    },
    change_log: [
      { date: '2021-07-01', summary: 'POPIA became fully enforceable after a 12-month grace period. Compliance mandatory for all organizations processing personal information in South Africa.' },
    ],
  },
]

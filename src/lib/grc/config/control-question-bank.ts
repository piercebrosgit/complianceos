/**
 * Framework-Specific Control Question Bank
 *
 * Static config following the regulation-seed-data.ts pattern.
 * ~235 questions across 9 frameworks for onboarding Step 7.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ControlQuestion {
  id: string
  framework: string
  domain: string
  control_ref: string
  question: string
  question_type: 'yes_no' | 'select' | 'multi_select' | 'text' | 'frequency' | 'maturity'
  options?: string[]
  help_text?: string
  weight: number
  tags: string[]
}

export interface FrameworkQuestionBank {
  framework: string
  display_name: string
  sections: Array<{
    title: string
    description: string
    questions: ControlQuestion[]
  }>
}

const MATURITY_OPTIONS = ['Not Implemented', 'Initial', 'Developing', 'Defined', 'Managed', 'Optimized']
const FREQUENCY_OPTIONS = ['Never', 'Ad-hoc', 'Annually', 'Semi-annually', 'Quarterly', 'Monthly', 'Continuously']

// ---------------------------------------------------------------------------
// ISO 27001 (~40 questions)
// ---------------------------------------------------------------------------

const ISO27001_BANK: FrameworkQuestionBank = {
  framework: 'iso27001',
  display_name: 'ISO 27001',
  sections: [
    {
      title: 'Information Security Policies (A.5)',
      description: 'Management direction and support for information security',
      questions: [
        { id: 'iso27001_a5_01', framework: 'iso27001', domain: 'information_security', control_ref: 'A.5', question: 'Is there a documented information security policy approved by management?', question_type: 'yes_no', weight: 5, tags: ['policy', 'governance'], help_text: 'A formal ISMS policy document signed off by senior management.' },
        { id: 'iso27001_a5_02', framework: 'iso27001', domain: 'information_security', control_ref: 'A.5', question: 'How often is the information security policy reviewed?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 3, tags: ['policy', 'review'], help_text: 'ISO 27001 recommends at least annual review.' },
        { id: 'iso27001_a5_03', framework: 'iso27001', domain: 'information_security', control_ref: 'A.5', question: 'Are information security roles and responsibilities clearly defined?', question_type: 'yes_no', weight: 4, tags: ['governance', 'roles'], help_text: 'All security responsibilities should be documented and assigned.' },
      ],
    },
    {
      title: 'Organization of Information Security (A.6)',
      description: 'Internal organization and mobile/teleworking',
      questions: [
        { id: 'iso27001_a6_01', framework: 'iso27001', domain: 'organization_of_security', control_ref: 'A.6', question: 'Is there a management framework to control implementation of information security?', question_type: 'yes_no', weight: 4, tags: ['governance', 'framework'], help_text: 'Coordination across the organization for security activities.' },
        { id: 'iso27001_a6_02', framework: 'iso27001', domain: 'organization_of_security', control_ref: 'A.6', question: 'Is there a contact established with relevant authorities (e.g., law enforcement)?', question_type: 'yes_no', weight: 2, tags: ['governance', 'contacts'], help_text: 'Maintaining appropriate contacts with authorities.' },
        { id: 'iso27001_a6_03', framework: 'iso27001', domain: 'mobile_teleworking', control_ref: 'A.6.2', question: 'Is there a mobile device management policy?', question_type: 'yes_no', weight: 3, tags: ['mobile', 'policy'], help_text: 'Policy addressing risks of working with mobile devices.' },
        { id: 'iso27001_a6_04', framework: 'iso27001', domain: 'mobile_teleworking', control_ref: 'A.6.2', question: 'Is there a formal teleworking/remote work security policy?', question_type: 'yes_no', weight: 3, tags: ['remote', 'policy'], help_text: 'Security policy and measures for teleworking activities.' },
      ],
    },
    {
      title: 'Human Resources Security (A.7)',
      description: 'Before, during, and after employment',
      questions: [
        { id: 'iso27001_a7_01', framework: 'iso27001', domain: 'human_resources_security', control_ref: 'A.7', question: 'Are background verification checks carried out on all candidates?', question_type: 'yes_no', weight: 3, tags: ['hr', 'screening'], help_text: 'Background checks proportional to business requirements and risk.' },
        { id: 'iso27001_a7_02', framework: 'iso27001', domain: 'human_resources_security', control_ref: 'A.7', question: 'Do employment contracts include information security responsibilities?', question_type: 'yes_no', weight: 4, tags: ['hr', 'contracts'], help_text: 'Contractual agreements for employees and contractors.' },
        { id: 'iso27001_a7_03', framework: 'iso27001', domain: 'human_resources_security', control_ref: 'A.7', question: 'What is the maturity of your security awareness training program?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['training', 'awareness'], help_text: 'Regular security awareness education and training.' },
        { id: 'iso27001_a7_04', framework: 'iso27001', domain: 'human_resources_security', control_ref: 'A.7', question: 'Is there a formal disciplinary process for security violations?', question_type: 'yes_no', weight: 3, tags: ['hr', 'discipline'], help_text: 'Formal process for employees who commit a security breach.' },
        { id: 'iso27001_a7_05', framework: 'iso27001', domain: 'human_resources_security', control_ref: 'A.7', question: 'Is there a process for revoking access upon termination?', question_type: 'yes_no', weight: 5, tags: ['hr', 'offboarding', 'access'], help_text: 'Timely revocation of all access rights upon termination.' },
      ],
    },
    {
      title: 'Asset Management (A.8)',
      description: 'Responsibility for assets and information classification',
      questions: [
        { id: 'iso27001_a8_01', framework: 'iso27001', domain: 'asset_management', control_ref: 'A.8', question: 'Is there an asset inventory that is regularly maintained?', question_type: 'yes_no', weight: 4, tags: ['assets', 'inventory'], help_text: 'Assets associated with information should be identified and inventoried.' },
        { id: 'iso27001_a8_02', framework: 'iso27001', domain: 'data_classification', control_ref: 'A.8.2', question: 'Is there a data classification scheme in place?', question_type: 'yes_no', weight: 4, tags: ['classification', 'data'], help_text: 'Information classified in terms of value, sensitivity, and criticality.' },
        { id: 'iso27001_a8_03', framework: 'iso27001', domain: 'asset_management', control_ref: 'A.8', question: 'Are there documented acceptable use rules for assets?', question_type: 'yes_no', weight: 3, tags: ['assets', 'acceptable_use'], help_text: 'Rules for acceptable use of information and assets.' },
        { id: 'iso27001_a8_04', framework: 'iso27001', domain: 'asset_management', control_ref: 'A.8', question: 'Is there a process for secure disposal of media?', question_type: 'yes_no', weight: 3, tags: ['assets', 'disposal'], help_text: 'Procedures for secure disposal of storage media.' },
      ],
    },
    {
      title: 'Access Control (A.9)',
      description: 'Business requirements and user access management',
      questions: [
        { id: 'iso27001_a9_01', framework: 'iso27001', domain: 'access_control', control_ref: 'A.9', question: 'Is there a documented access control policy?', question_type: 'yes_no', weight: 5, tags: ['access', 'policy'], help_text: 'Policy based on business and security requirements.' },
        { id: 'iso27001_a9_02', framework: 'iso27001', domain: 'access_control', control_ref: 'A.9', question: 'Is multi-factor authentication implemented for critical systems?', question_type: 'yes_no', weight: 5, tags: ['access', 'mfa', 'authentication'], help_text: 'MFA for access to sensitive systems and data.' },
        { id: 'iso27001_a9_03', framework: 'iso27001', domain: 'access_control', control_ref: 'A.9', question: 'How often are user access rights reviewed?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['access', 'review'], help_text: 'Regular review of user access rights by asset owners.' },
        { id: 'iso27001_a9_04', framework: 'iso27001', domain: 'access_control', control_ref: 'A.9', question: 'Is the principle of least privilege applied?', question_type: 'yes_no', weight: 4, tags: ['access', 'least_privilege'], help_text: 'Users only have access needed for their roles.' },
        { id: 'iso27001_a9_05', framework: 'iso27001', domain: 'access_control', control_ref: 'A.9', question: 'Is there a formal user registration/deregistration process?', question_type: 'yes_no', weight: 4, tags: ['access', 'provisioning'], help_text: 'Formal process to assign and revoke access rights.' },
      ],
    },
    {
      title: 'Cryptography & Operations (A.10, A.12)',
      description: 'Cryptographic controls and operational procedures',
      questions: [
        { id: 'iso27001_a10_01', framework: 'iso27001', domain: 'cryptography', control_ref: 'A.10', question: 'Is there a policy on the use of cryptographic controls?', question_type: 'yes_no', weight: 4, tags: ['cryptography', 'policy'], help_text: 'Policy on use of cryptographic controls for protection of information.' },
        { id: 'iso27001_a10_02', framework: 'iso27001', domain: 'cryptography', control_ref: 'A.10', question: 'Is there a key management policy and procedure?', question_type: 'yes_no', weight: 4, tags: ['cryptography', 'key_management'], help_text: 'Policy on use, protection, and lifetime of cryptographic keys.' },
        { id: 'iso27001_a12_01', framework: 'iso27001', domain: 'operations_security', control_ref: 'A.12', question: 'Are operating procedures documented and maintained?', question_type: 'yes_no', weight: 3, tags: ['operations', 'procedures'], help_text: 'Documented operating procedures made available to users.' },
        { id: 'iso27001_a12_02', framework: 'iso27001', domain: 'change_management', control_ref: 'A.12.1.2', question: 'Is there a formal change management process?', question_type: 'yes_no', weight: 4, tags: ['change_management', 'operations'], help_text: 'Controls for changes to systems and processing facilities.' },
        { id: 'iso27001_a12_03', framework: 'iso27001', domain: 'operations_security', control_ref: 'A.12', question: 'Are backups performed and tested regularly?', question_type: 'yes_no', weight: 5, tags: ['backup', 'recovery'], help_text: 'Backup copies of information taken and tested regularly.' },
        { id: 'iso27001_a12_04', framework: 'iso27001', domain: 'operations_security', control_ref: 'A.12', question: 'What is the maturity of your logging and monitoring?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['logging', 'monitoring'], help_text: 'Event logging and monitoring of systems.' },
        { id: 'iso27001_a12_05', framework: 'iso27001', domain: 'operations_security', control_ref: 'A.12', question: 'Is there a vulnerability management process?', question_type: 'yes_no', weight: 5, tags: ['vulnerability', 'patching'], help_text: 'Technical vulnerabilities managed through timely patching.' },
      ],
    },
    {
      title: 'Communications & Supplier Security (A.13, A.15)',
      description: 'Network security and third-party relationships',
      questions: [
        { id: 'iso27001_a13_01', framework: 'iso27001', domain: 'network_security', control_ref: 'A.13', question: 'Are networks managed and controlled to protect information?', question_type: 'yes_no', weight: 4, tags: ['network', 'controls'], help_text: 'Networks managed to protect information in systems and applications.' },
        { id: 'iso27001_a13_02', framework: 'iso27001', domain: 'communications_security', control_ref: 'A.13', question: 'Are there information transfer policies?', question_type: 'yes_no', weight: 3, tags: ['transfer', 'policy'], help_text: 'Formal transfer policies, procedures, and controls.' },
        { id: 'iso27001_a15_01', framework: 'iso27001', domain: 'supplier_relationships', control_ref: 'A.15', question: 'Is there a supplier information security policy?', question_type: 'yes_no', weight: 4, tags: ['supplier', 'policy'], help_text: 'Security requirements for mitigating supplier access risks.' },
        { id: 'iso27001_a15_02', framework: 'iso27001', domain: 'supplier_relationships', control_ref: 'A.15', question: 'Are supplier security agreements in place?', question_type: 'yes_no', weight: 4, tags: ['supplier', 'agreements'], help_text: 'All relevant security requirements established with suppliers.' },
        { id: 'iso27001_a15_03', framework: 'iso27001', domain: 'supplier_relationships', control_ref: 'A.15', question: 'How often are supplier services monitored and reviewed?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 3, tags: ['supplier', 'monitoring'], help_text: 'Regular monitoring and review of supplier service delivery.' },
      ],
    },
    {
      title: 'Incident & Continuity (A.16, A.17, A.18)',
      description: 'Incident management, business continuity, and compliance',
      questions: [
        { id: 'iso27001_a16_01', framework: 'iso27001', domain: 'incident_management', control_ref: 'A.16', question: 'Is there a documented incident response plan?', question_type: 'yes_no', weight: 5, tags: ['incident', 'response'], help_text: 'Management responsibilities and procedures for incident response.' },
        { id: 'iso27001_a16_02', framework: 'iso27001', domain: 'incident_management', control_ref: 'A.16', question: 'Is there a process for reporting security events?', question_type: 'yes_no', weight: 4, tags: ['incident', 'reporting'], help_text: 'Security events reported through appropriate channels.' },
        { id: 'iso27001_a17_01', framework: 'iso27001', domain: 'business_continuity', control_ref: 'A.17', question: 'Is information security included in business continuity planning?', question_type: 'yes_no', weight: 5, tags: ['bcp', 'continuity'], help_text: 'Information security continuity embedded in business continuity.' },
        { id: 'iso27001_a17_02', framework: 'iso27001', domain: 'business_continuity', control_ref: 'A.17', question: 'How often are continuity plans tested?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['bcp', 'testing'], help_text: 'Verify continuity controls at regular intervals.' },
        { id: 'iso27001_a18_01', framework: 'iso27001', domain: 'compliance', control_ref: 'A.18', question: 'Are applicable legal and regulatory requirements identified?', question_type: 'yes_no', weight: 4, tags: ['compliance', 'legal'], help_text: 'All relevant requirements explicitly identified and documented.' },
        { id: 'iso27001_a18_02', framework: 'iso27001', domain: 'compliance', control_ref: 'A.18', question: 'How often are independent security reviews conducted?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 3, tags: ['compliance', 'audit'], help_text: 'Independent review of the information security approach.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// SOC 2 (~30 questions)
// ---------------------------------------------------------------------------

const SOC2_BANK: FrameworkQuestionBank = {
  framework: 'soc2',
  display_name: 'SOC 2',
  sections: [
    {
      title: 'Control Environment (CC1)',
      description: 'Commitment to integrity and ethical values',
      questions: [
        { id: 'soc2_cc1_01', framework: 'soc2', domain: 'information_security', control_ref: 'CC1', question: 'Does the organization demonstrate a commitment to integrity and ethical values?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['governance', 'ethics'], help_text: 'Board and management set the tone at the top for ethical behavior.' },
        { id: 'soc2_cc1_02', framework: 'soc2', domain: 'information_security', control_ref: 'CC1', question: 'Is there independent board oversight of internal controls?', question_type: 'yes_no', weight: 3, tags: ['governance', 'board'], help_text: 'Board exercises oversight of internal control development.' },
        { id: 'soc2_cc1_03', framework: 'soc2', domain: 'information_security', control_ref: 'CC1', question: 'Are information security responsibilities clearly defined and communicated?', question_type: 'yes_no', weight: 4, tags: ['governance', 'roles'], help_text: 'Structures, reporting lines, and responsibilities established.' },
      ],
    },
    {
      title: 'Communication & Information (CC2)',
      description: 'Internal and external communication',
      questions: [
        { id: 'soc2_cc2_01', framework: 'soc2', domain: 'information_security', control_ref: 'CC2', question: 'Are security policies communicated to all employees?', question_type: 'yes_no', weight: 4, tags: ['communication', 'policy'], help_text: 'Internal communication of security policies and responsibilities.' },
        { id: 'soc2_cc2_02', framework: 'soc2', domain: 'information_security', control_ref: 'CC2', question: 'Are external parties informed about their security commitments?', question_type: 'yes_no', weight: 3, tags: ['communication', 'external'], help_text: 'Commitments communicated to external parties including customers.' },
      ],
    },
    {
      title: 'Risk Assessment (CC3)',
      description: 'Risk identification and management',
      questions: [
        { id: 'soc2_cc3_01', framework: 'soc2', domain: 'risk_management', control_ref: 'CC3', question: 'Is there a formal risk assessment process?', question_type: 'yes_no', weight: 5, tags: ['risk', 'assessment'], help_text: 'Objectives specified to identify and assess risks.' },
        { id: 'soc2_cc3_02', framework: 'soc2', domain: 'risk_management', control_ref: 'CC3', question: 'How often are risk assessments conducted?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['risk', 'frequency'], help_text: 'Regular risk identification and analysis activities.' },
        { id: 'soc2_cc3_03', framework: 'soc2', domain: 'risk_management', control_ref: 'CC3', question: 'Is fraud risk considered in the risk assessment?', question_type: 'yes_no', weight: 3, tags: ['risk', 'fraud'], help_text: 'Assessment of potential for fraud.' },
      ],
    },
    {
      title: 'Monitoring & Control Activities (CC4-CC5)',
      description: 'Monitoring activities and control implementation',
      questions: [
        { id: 'soc2_cc4_01', framework: 'soc2', domain: 'operations_security', control_ref: 'CC4', question: 'Are internal controls monitored on an ongoing basis?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['monitoring', 'controls'], help_text: 'Ongoing evaluation of internal control components.' },
        { id: 'soc2_cc4_02', framework: 'soc2', domain: 'operations_security', control_ref: 'CC4', question: 'Are deficiencies communicated and remediated in a timely manner?', question_type: 'yes_no', weight: 4, tags: ['monitoring', 'remediation'], help_text: 'Internal control deficiencies communicated to responsible parties.' },
        { id: 'soc2_cc5_01', framework: 'soc2', domain: 'operations_security', control_ref: 'CC5', question: 'Are control activities designed to mitigate risks?', question_type: 'yes_no', weight: 4, tags: ['controls', 'design'], help_text: 'Control activities selected and developed to mitigate risks.' },
        { id: 'soc2_cc5_02', framework: 'soc2', domain: 'operations_security', control_ref: 'CC5', question: 'Are general IT controls in place for technology infrastructure?', question_type: 'yes_no', weight: 4, tags: ['controls', 'technology'], help_text: 'Technology controls deployed through policies and procedures.' },
      ],
    },
    {
      title: 'Logical & Physical Access (CC6)',
      description: 'Access controls and authentication',
      questions: [
        { id: 'soc2_cc6_01', framework: 'soc2', domain: 'access_control', control_ref: 'CC6', question: 'Is logical access restricted to authorized users?', question_type: 'yes_no', weight: 5, tags: ['access', 'logical'], help_text: 'Logical access controls implemented for systems and data.' },
        { id: 'soc2_cc6_02', framework: 'soc2', domain: 'access_control', control_ref: 'CC6', question: 'Is there a formal process for granting and removing access?', question_type: 'yes_no', weight: 5, tags: ['access', 'provisioning'], help_text: 'New, modified, or removed access is managed through a formal process.' },
        { id: 'soc2_cc6_03', framework: 'soc2', domain: 'physical_security', control_ref: 'CC6', question: 'Are physical access controls implemented for data centers and offices?', question_type: 'yes_no', weight: 4, tags: ['access', 'physical'], help_text: 'Physical access to facilities and assets restricted.' },
        { id: 'soc2_cc6_04', framework: 'soc2', domain: 'cryptography', control_ref: 'CC6', question: 'Is data encrypted in transit and at rest?', question_type: 'yes_no', weight: 5, tags: ['encryption', 'data_protection'], help_text: 'Encryption for transmission and storage of sensitive data.' },
        { id: 'soc2_cc6_05', framework: 'soc2', domain: 'access_control', control_ref: 'CC6', question: 'Is multi-factor authentication required for remote access?', question_type: 'yes_no', weight: 5, tags: ['access', 'mfa'], help_text: 'MFA required for all remote and privileged access.' },
      ],
    },
    {
      title: 'System Operations & Change Management (CC7-CC8)',
      description: 'Monitoring, incident response, and change management',
      questions: [
        { id: 'soc2_cc7_01', framework: 'soc2', domain: 'operations_security', control_ref: 'CC7', question: 'Are systems monitored for anomalies and security events?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['monitoring', 'detection'], help_text: 'Infrastructure and software monitored for anomalies.' },
        { id: 'soc2_cc7_02', framework: 'soc2', domain: 'incident_management', control_ref: 'CC7', question: 'Is there an incident response plan that is regularly tested?', question_type: 'yes_no', weight: 5, tags: ['incident', 'response'], help_text: 'Security incidents identified, reported, and responded to.' },
        { id: 'soc2_cc7_03', framework: 'soc2', domain: 'operations_security', control_ref: 'CC7', question: 'Are vulnerabilities identified and remediated timely?', question_type: 'yes_no', weight: 5, tags: ['vulnerability', 'remediation'], help_text: 'Vulnerability identification and remediation process.' },
        { id: 'soc2_cc8_01', framework: 'soc2', domain: 'change_management', control_ref: 'CC8', question: 'Is there a formal change management process for systems?', question_type: 'yes_no', weight: 4, tags: ['change', 'management'], help_text: 'Changes to infrastructure and software authorized and tested.' },
        { id: 'soc2_cc8_02', framework: 'soc2', domain: 'change_management', control_ref: 'CC8', question: 'Are changes tested before deployment to production?', question_type: 'yes_no', weight: 4, tags: ['change', 'testing'], help_text: 'Changes tested before deployment to production environment.' },
      ],
    },
    {
      title: 'Risk Mitigation (CC9)',
      description: 'Vendor management and business disruption',
      questions: [
        { id: 'soc2_cc9_01', framework: 'soc2', domain: 'supplier_relationships', control_ref: 'CC9', question: 'Is there a vendor risk management program?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['vendor', 'risk'], help_text: 'Vendor and business partner risks identified and mitigated.' },
        { id: 'soc2_cc9_02', framework: 'soc2', domain: 'business_continuity', control_ref: 'CC9', question: 'Is there a business continuity and disaster recovery plan?', question_type: 'yes_no', weight: 5, tags: ['bcp', 'drp'], help_text: 'Business disruption risk mitigation through continuity planning.' },
        { id: 'soc2_cc9_03', framework: 'soc2', domain: 'business_continuity', control_ref: 'CC9', question: 'How often is the DR plan tested?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['drp', 'testing'], help_text: 'Regular testing of disaster recovery capabilities.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// GDPR (~25 questions)
// ---------------------------------------------------------------------------

const GDPR_BANK: FrameworkQuestionBank = {
  framework: 'gdpr',
  display_name: 'GDPR',
  sections: [
    {
      title: 'Lawfulness & Transparency (Art. 5-6)',
      description: 'Data processing principles and legal bases',
      questions: [
        { id: 'gdpr_law_01', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.5', question: 'Are all personal data processing activities documented with legal bases?', question_type: 'yes_no', weight: 5, tags: ['lawfulness', 'documentation'], help_text: 'Records of processing activities under Article 30.' },
        { id: 'gdpr_law_02', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.5', question: 'Is there a privacy notice provided to data subjects?', question_type: 'yes_no', weight: 5, tags: ['transparency', 'notice'], help_text: 'Clear and accessible privacy notice under Articles 13-14.' },
        { id: 'gdpr_law_03', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.6', question: 'Are consent mechanisms compliant with GDPR requirements?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['consent', 'lawfulness'], help_text: 'Freely given, specific, informed, unambiguous consent.' },
        { id: 'gdpr_law_04', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.5', question: 'Is data minimization applied to all processing activities?', question_type: 'yes_no', weight: 4, tags: ['minimization', 'principles'], help_text: 'Personal data adequate, relevant, and limited to what is necessary.' },
      ],
    },
    {
      title: 'Data Subject Rights (Art. 15-22)',
      description: 'Handling individual rights requests',
      questions: [
        { id: 'gdpr_dsr_01', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.15', question: 'Is there a process for handling data subject access requests?', question_type: 'yes_no', weight: 5, tags: ['rights', 'access'], help_text: 'Ability to respond to access requests within 30 days.' },
        { id: 'gdpr_dsr_02', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.17', question: 'Is there a process for handling right to erasure requests?', question_type: 'yes_no', weight: 5, tags: ['rights', 'erasure'], help_text: 'Right to erasure ("right to be forgotten") implementation.' },
        { id: 'gdpr_dsr_03', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.20', question: 'Can you provide data in a portable format when requested?', question_type: 'yes_no', weight: 3, tags: ['rights', 'portability'], help_text: 'Provide personal data in a structured, machine-readable format.' },
        { id: 'gdpr_dsr_04', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.21', question: 'Is there a mechanism for data subjects to object to processing?', question_type: 'yes_no', weight: 4, tags: ['rights', 'objection'], help_text: 'Right to object to processing including profiling.' },
      ],
    },
    {
      title: 'Security & Breach (Art. 32-34)',
      description: 'Security measures and breach notification',
      questions: [
        { id: 'gdpr_sec_01', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.32', question: 'Are appropriate technical and organizational security measures implemented?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['security', 'measures'], help_text: 'Security measures appropriate to the risk level.' },
        { id: 'gdpr_sec_02', framework: 'gdpr', domain: 'incident_management', control_ref: 'Art.33', question: 'Can you notify the supervisory authority within 72 hours of a breach?', question_type: 'yes_no', weight: 5, tags: ['breach', 'notification'], help_text: 'Breach notification to DPA within 72 hours.' },
        { id: 'gdpr_sec_03', framework: 'gdpr', domain: 'incident_management', control_ref: 'Art.34', question: 'Is there a process for notifying affected data subjects of breaches?', question_type: 'yes_no', weight: 5, tags: ['breach', 'subject_notification'], help_text: 'Communication to data subjects when breach is high risk.' },
        { id: 'gdpr_sec_04', framework: 'gdpr', domain: 'cryptography', control_ref: 'Art.32', question: 'Is personal data encrypted in transit and at rest?', question_type: 'yes_no', weight: 4, tags: ['encryption', 'security'], help_text: 'Pseudonymization and encryption of personal data.' },
      ],
    },
    {
      title: 'DPO, DPIA & Transfers (Art. 35-49)',
      description: 'Data protection officer, impact assessments, and transfers',
      questions: [
        { id: 'gdpr_dpo_01', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.37', question: 'Has a Data Protection Officer (DPO) been appointed where required?', question_type: 'yes_no', weight: 4, tags: ['dpo', 'governance'], help_text: 'DPO required for public bodies or large-scale processing.' },
        { id: 'gdpr_dpo_02', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.35', question: 'Are Data Protection Impact Assessments conducted for high-risk processing?', question_type: 'yes_no', weight: 4, tags: ['dpia', 'risk'], help_text: 'DPIA required when processing likely results in high risk.' },
        { id: 'gdpr_dpo_03', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.44', question: 'Are adequate safeguards in place for international data transfers?', question_type: 'yes_no', weight: 5, tags: ['transfers', 'international'], help_text: 'SCCs, BCRs, or adequacy decisions for cross-border transfers.' },
        { id: 'gdpr_dpo_04', framework: 'gdpr', domain: 'supplier_relationships', control_ref: 'Art.28', question: 'Are Data Processing Agreements in place with all processors?', question_type: 'yes_no', weight: 5, tags: ['dpa', 'processors'], help_text: 'Written DPA with all third-party data processors.' },
        { id: 'gdpr_dpo_05', framework: 'gdpr', domain: 'data_retention', control_ref: 'Art.5', question: 'Is there a data retention and deletion policy?', question_type: 'yes_no', weight: 4, tags: ['retention', 'deletion'], help_text: 'Personal data kept no longer than necessary.' },
        { id: 'gdpr_dpo_06', framework: 'gdpr', domain: 'privacy', control_ref: 'Art.25', question: 'Is privacy by design and default applied to new systems?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['privacy_by_design', 'development'], help_text: 'Data protection integrated into processing activities.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// HIPAA (~20 questions)
// ---------------------------------------------------------------------------

const HIPAA_BANK: FrameworkQuestionBank = {
  framework: 'hipaa',
  display_name: 'HIPAA',
  sections: [
    {
      title: 'Privacy Rule',
      description: 'Protection of individually identifiable health information',
      questions: [
        { id: 'hipaa_priv_01', framework: 'hipaa', domain: 'privacy', control_ref: 'Privacy', question: 'Is there a Notice of Privacy Practices provided to individuals?', question_type: 'yes_no', weight: 5, tags: ['privacy', 'notice'], help_text: 'Written notice of privacy practices for PHI use and disclosure.' },
        { id: 'hipaa_priv_02', framework: 'hipaa', domain: 'privacy', control_ref: 'Privacy', question: 'Are minimum necessary standards applied to PHI access?', question_type: 'yes_no', weight: 4, tags: ['privacy', 'minimum_necessary'], help_text: 'Limit PHI use and disclosure to the minimum necessary.' },
        { id: 'hipaa_priv_03', framework: 'hipaa', domain: 'privacy', control_ref: 'Privacy', question: 'Is individual authorization obtained for non-routine disclosures?', question_type: 'yes_no', weight: 4, tags: ['privacy', 'authorization'], help_text: 'Written authorization for uses beyond treatment, payment, operations.' },
        { id: 'hipaa_priv_04', framework: 'hipaa', domain: 'privacy', control_ref: 'Privacy', question: 'Can individuals request amendments to their PHI?', question_type: 'yes_no', weight: 3, tags: ['privacy', 'amendments'], help_text: 'Process for individuals to request changes to their health records.' },
      ],
    },
    {
      title: 'Security Rule — Administrative Safeguards',
      description: 'Administrative controls for ePHI protection',
      questions: [
        { id: 'hipaa_admin_01', framework: 'hipaa', domain: 'risk_management', control_ref: 'Security', question: 'Has a comprehensive risk analysis been conducted?', question_type: 'yes_no', weight: 5, tags: ['risk', 'analysis'], help_text: 'Accurate and thorough assessment of potential risks to ePHI.' },
        { id: 'hipaa_admin_02', framework: 'hipaa', domain: 'human_resources_security', control_ref: 'Security', question: 'Is there a security awareness and training program?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['training', 'awareness'], help_text: 'Security awareness training for all workforce members.' },
        { id: 'hipaa_admin_03', framework: 'hipaa', domain: 'access_control', control_ref: 'Security', question: 'Are workforce members given appropriate access to ePHI?', question_type: 'yes_no', weight: 5, tags: ['access', 'authorization'], help_text: 'Policies implementing information access management.' },
        { id: 'hipaa_admin_04', framework: 'hipaa', domain: 'incident_management', control_ref: 'Security', question: 'Is there a security incident response procedure?', question_type: 'yes_no', weight: 5, tags: ['incident', 'response'], help_text: 'Policies for reporting, responding to, and mitigating security incidents.' },
        { id: 'hipaa_admin_05', framework: 'hipaa', domain: 'business_continuity', control_ref: 'Security', question: 'Is there a contingency plan for ePHI systems?', question_type: 'yes_no', weight: 5, tags: ['contingency', 'drp'], help_text: 'Data backup, disaster recovery, and emergency operations plans.' },
      ],
    },
    {
      title: 'Security Rule — Technical & Physical Safeguards',
      description: 'Technical and physical controls for ePHI',
      questions: [
        { id: 'hipaa_tech_01', framework: 'hipaa', domain: 'access_control', control_ref: 'Security', question: 'Are unique user IDs assigned for system access?', question_type: 'yes_no', weight: 5, tags: ['access', 'identification'], help_text: 'Unique user identification for each workforce member.' },
        { id: 'hipaa_tech_02', framework: 'hipaa', domain: 'access_control', control_ref: 'Security', question: 'Is automatic logoff implemented for idle sessions?', question_type: 'yes_no', weight: 3, tags: ['access', 'logoff'], help_text: 'Electronic procedures that terminate sessions after inactivity.' },
        { id: 'hipaa_tech_03', framework: 'hipaa', domain: 'cryptography', control_ref: 'Security', question: 'Is ePHI encrypted during transmission?', question_type: 'yes_no', weight: 5, tags: ['encryption', 'transmission'], help_text: 'Technical security measures to guard against unauthorized access during transmission.' },
        { id: 'hipaa_tech_04', framework: 'hipaa', domain: 'operations_security', control_ref: 'Security', question: 'Are audit controls in place to record system activity?', question_type: 'yes_no', weight: 4, tags: ['audit', 'logging'], help_text: 'Hardware, software, or procedural mechanisms to record system activity.' },
        { id: 'hipaa_tech_05', framework: 'hipaa', domain: 'physical_security', control_ref: 'Security', question: 'Are facility access controls implemented?', question_type: 'yes_no', weight: 4, tags: ['physical', 'access'], help_text: 'Physical safeguards to limit access to electronic information systems.' },
      ],
    },
    {
      title: 'Breach Notification Rule',
      description: 'Breach notification requirements',
      questions: [
        { id: 'hipaa_breach_01', framework: 'hipaa', domain: 'incident_management', control_ref: 'Breach', question: 'Is there a breach notification procedure that meets the 60-day requirement?', question_type: 'yes_no', weight: 5, tags: ['breach', 'notification'], help_text: 'Notification to individuals within 60 days of breach discovery.' },
        { id: 'hipaa_breach_02', framework: 'hipaa', domain: 'incident_management', control_ref: 'Breach', question: 'Are Business Associate Agreements in place with all BAs?', question_type: 'yes_no', weight: 5, tags: ['baa', 'agreements'], help_text: 'Written BAAs with all business associates handling PHI.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// PCI DSS (~35 questions)
// ---------------------------------------------------------------------------

const PCIDSS_BANK: FrameworkQuestionBank = {
  framework: 'pci_dss',
  display_name: 'PCI DSS',
  sections: [
    {
      title: 'Network Security (Req. 1-2)',
      description: 'Firewalls and secure configurations',
      questions: [
        { id: 'pci_net_01', framework: 'pci_dss', domain: 'network_security', control_ref: 'Req.1', question: 'Are firewalls installed and configured to protect cardholder data?', question_type: 'yes_no', weight: 5, tags: ['firewall', 'network'], help_text: 'Install and maintain network security controls.' },
        { id: 'pci_net_02', framework: 'pci_dss', domain: 'network_security', control_ref: 'Req.1', question: 'Is there network segmentation between CDE and other networks?', question_type: 'yes_no', weight: 5, tags: ['segmentation', 'cde'], help_text: 'Network segmentation to isolate cardholder data environment.' },
        { id: 'pci_net_03', framework: 'pci_dss', domain: 'change_management', control_ref: 'Req.2', question: 'Are vendor-supplied defaults changed before deployment?', question_type: 'yes_no', weight: 5, tags: ['configuration', 'hardening'], help_text: 'Apply secure configurations to all system components.' },
        { id: 'pci_net_04', framework: 'pci_dss', domain: 'network_security', control_ref: 'Req.2', question: 'Is there a system hardening standard?', question_type: 'yes_no', weight: 4, tags: ['hardening', 'standards'], help_text: 'Configuration standards for all system components.' },
      ],
    },
    {
      title: 'Data Protection (Req. 3-4)',
      description: 'Storage and transmission of cardholder data',
      questions: [
        { id: 'pci_data_01', framework: 'pci_dss', domain: 'data_classification', control_ref: 'Req.3', question: 'Is stored cardholder data minimized and retention policies defined?', question_type: 'yes_no', weight: 5, tags: ['data', 'retention'], help_text: 'Keep cardholder data storage to a minimum.' },
        { id: 'pci_data_02', framework: 'pci_dss', domain: 'cryptography', control_ref: 'Req.3', question: 'Is stored PAN rendered unreadable (encryption, truncation, hashing)?', question_type: 'yes_no', weight: 5, tags: ['encryption', 'pan'], help_text: 'Render PAN unreadable anywhere it is stored.' },
        { id: 'pci_data_03', framework: 'pci_dss', domain: 'cryptography', control_ref: 'Req.3', question: 'Are cryptographic keys properly managed?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['key_management', 'cryptography'], help_text: 'Key management procedures for cryptographic keys.' },
        { id: 'pci_data_04', framework: 'pci_dss', domain: 'cryptography', control_ref: 'Req.4', question: 'Is cardholder data encrypted during transmission over public networks?', question_type: 'yes_no', weight: 5, tags: ['encryption', 'transmission'], help_text: 'Strong cryptography for transmission of cardholder data.' },
      ],
    },
    {
      title: 'Vulnerability & Access (Req. 5-8)',
      description: 'Anti-malware, patching, access control, and authentication',
      questions: [
        { id: 'pci_vuln_01', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.5', question: 'Is anti-malware software deployed on all applicable systems?', question_type: 'yes_no', weight: 4, tags: ['malware', 'protection'], help_text: 'Protect all systems against malware.' },
        { id: 'pci_vuln_02', framework: 'pci_dss', domain: 'secure_development', control_ref: 'Req.6', question: 'Are applications developed following secure coding guidelines?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['development', 'secure_coding'], help_text: 'Develop and maintain secure systems and software.' },
        { id: 'pci_vuln_03', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.6', question: 'Are security patches applied within 30 days of release?', question_type: 'yes_no', weight: 5, tags: ['patching', 'vulnerability'], help_text: 'Install critical security patches within one month of release.' },
        { id: 'pci_vuln_04', framework: 'pci_dss', domain: 'access_control', control_ref: 'Req.7', question: 'Is access to cardholder data restricted by business need-to-know?', question_type: 'yes_no', weight: 5, tags: ['access', 'need_to_know'], help_text: 'Restrict access to system components and cardholder data.' },
        { id: 'pci_vuln_05', framework: 'pci_dss', domain: 'access_control', control_ref: 'Req.8', question: 'Are unique IDs assigned to each person with computer access?', question_type: 'yes_no', weight: 5, tags: ['access', 'identification'], help_text: 'Identify users and authenticate access to system components.' },
        { id: 'pci_vuln_06', framework: 'pci_dss', domain: 'access_control', control_ref: 'Req.8', question: 'Is multi-factor authentication used for all remote network access?', question_type: 'yes_no', weight: 5, tags: ['mfa', 'remote'], help_text: 'MFA for all remote network access originating from outside the network.' },
      ],
    },
    {
      title: 'Physical & Monitoring (Req. 9-10)',
      description: 'Physical access and logging/monitoring',
      questions: [
        { id: 'pci_phys_01', framework: 'pci_dss', domain: 'physical_security', control_ref: 'Req.9', question: 'Is physical access to cardholder data restricted?', question_type: 'yes_no', weight: 5, tags: ['physical', 'access'], help_text: 'Restrict physical access to cardholder data.' },
        { id: 'pci_phys_02', framework: 'pci_dss', domain: 'physical_security', control_ref: 'Req.9', question: 'Is media containing cardholder data physically secured?', question_type: 'yes_no', weight: 4, tags: ['physical', 'media'], help_text: 'Physically secure all media containing cardholder data.' },
        { id: 'pci_mon_01', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.10', question: 'Are all access to network resources and cardholder data logged?', question_type: 'yes_no', weight: 5, tags: ['logging', 'monitoring'], help_text: 'Log and monitor all access to network resources and cardholder data.' },
        { id: 'pci_mon_02', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.10', question: 'Are audit trails reviewed daily?', question_type: 'yes_no', weight: 4, tags: ['logging', 'review'], help_text: 'Review logs and security events for all system components.' },
        { id: 'pci_mon_03', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.10', question: 'Are audit logs protected from modification?', question_type: 'yes_no', weight: 4, tags: ['logging', 'integrity'], help_text: 'Protect audit trails so they cannot be altered.' },
      ],
    },
    {
      title: 'Testing & Policy (Req. 11-12)',
      description: 'Regular testing and information security policy',
      questions: [
        { id: 'pci_test_01', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.11', question: 'Are vulnerability scans run at least quarterly?', question_type: 'yes_no', weight: 5, tags: ['vulnerability', 'scanning'], help_text: 'Run internal and external vulnerability scans quarterly.' },
        { id: 'pci_test_02', framework: 'pci_dss', domain: 'operations_security', control_ref: 'Req.11', question: 'Is penetration testing conducted annually?', question_type: 'yes_no', weight: 4, tags: ['penetration', 'testing'], help_text: 'Perform penetration testing at least annually.' },
        { id: 'pci_test_03', framework: 'pci_dss', domain: 'network_security', control_ref: 'Req.11', question: 'Are wireless access points detected and monitored?', question_type: 'yes_no', weight: 3, tags: ['wireless', 'detection'], help_text: 'Implement processes to test for unauthorized wireless access points.' },
        { id: 'pci_pol_01', framework: 'pci_dss', domain: 'information_security', control_ref: 'Req.12', question: 'Is there a comprehensive information security policy?', question_type: 'yes_no', weight: 5, tags: ['policy', 'security'], help_text: 'Maintain a policy that addresses information security for all personnel.' },
        { id: 'pci_pol_02', framework: 'pci_dss', domain: 'human_resources_security', control_ref: 'Req.12', question: 'Is security awareness training provided upon hire and annually?', question_type: 'yes_no', weight: 4, tags: ['training', 'awareness'], help_text: 'Implement a formal security awareness program.' },
        { id: 'pci_pol_03', framework: 'pci_dss', domain: 'supplier_relationships', control_ref: 'Req.12', question: 'Are service providers managed and monitored?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['vendor', 'management'], help_text: 'Manage and monitor service providers with access to cardholder data.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// NIST CSF (~25 questions)
// ---------------------------------------------------------------------------

const NIST_CSF_BANK: FrameworkQuestionBank = {
  framework: 'nist_csf',
  display_name: 'NIST CSF',
  sections: [
    {
      title: 'Govern (GV)',
      description: 'Organizational context, risk management strategy, and oversight',
      questions: [
        { id: 'nist_csf_gv_01', framework: 'nist_csf', domain: 'information_security', control_ref: 'GV', question: 'Is there a cybersecurity risk management strategy?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['governance', 'strategy'], help_text: 'Organizational understanding and governance of cybersecurity risk.' },
        { id: 'nist_csf_gv_02', framework: 'nist_csf', domain: 'risk_management', control_ref: 'GV', question: 'Are cybersecurity roles and responsibilities defined?', question_type: 'yes_no', weight: 4, tags: ['governance', 'roles'], help_text: 'Defined roles, responsibilities, and authorities for cybersecurity.' },
        { id: 'nist_csf_gv_03', framework: 'nist_csf', domain: 'compliance', control_ref: 'GV', question: 'Are legal and regulatory requirements tracked and addressed?', question_type: 'yes_no', weight: 4, tags: ['governance', 'compliance'], help_text: 'Understanding and management of legal and regulatory requirements.' },
        { id: 'nist_csf_gv_04', framework: 'nist_csf', domain: 'supplier_relationships', control_ref: 'GV', question: 'Is cybersecurity supply chain risk managed?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['supply_chain', 'risk'], help_text: 'Supply chain risk management priorities and processes.' },
      ],
    },
    {
      title: 'Identify (ID)',
      description: 'Asset management and risk assessment',
      questions: [
        { id: 'nist_csf_id_01', framework: 'nist_csf', domain: 'asset_management', control_ref: 'ID', question: 'Are all hardware and software assets inventoried?', question_type: 'yes_no', weight: 4, tags: ['assets', 'inventory'], help_text: 'Physical and software assets within the organization are inventoried.' },
        { id: 'nist_csf_id_02', framework: 'nist_csf', domain: 'risk_management', control_ref: 'ID', question: 'Is there a formal risk assessment process?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['risk', 'assessment'], help_text: 'Organization understands cybersecurity risks to operations and assets.' },
        { id: 'nist_csf_id_03', framework: 'nist_csf', domain: 'data_classification', control_ref: 'ID', question: 'Are data flows and data classification schemes documented?', question_type: 'yes_no', weight: 3, tags: ['data', 'classification'], help_text: 'Data flows, classification, and criticality understood.' },
      ],
    },
    {
      title: 'Protect (PR)',
      description: 'Access control, training, and data security',
      questions: [
        { id: 'nist_csf_pr_01', framework: 'nist_csf', domain: 'access_control', control_ref: 'PR', question: 'Are identities, credentials, and access managed?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['access', 'identity'], help_text: 'Access to assets managed consistent with risk assessment.' },
        { id: 'nist_csf_pr_02', framework: 'nist_csf', domain: 'human_resources_security', control_ref: 'PR', question: 'Is cybersecurity awareness training provided?', question_type: 'yes_no', weight: 4, tags: ['training', 'awareness'], help_text: 'All users informed and trained in cybersecurity awareness.' },
        { id: 'nist_csf_pr_03', framework: 'nist_csf', domain: 'cryptography', control_ref: 'PR', question: 'Is data-at-rest and data-in-transit protected?', question_type: 'yes_no', weight: 5, tags: ['data', 'protection'], help_text: 'Data security measures implemented for rest and transit.' },
        { id: 'nist_csf_pr_04', framework: 'nist_csf', domain: 'operations_security', control_ref: 'PR', question: 'Are system configurations managed and maintained?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['configuration', 'maintenance'], help_text: 'Information system configurations managed with baselines.' },
        { id: 'nist_csf_pr_05', framework: 'nist_csf', domain: 'business_continuity', control_ref: 'PR', question: 'Are backups conducted and tested?', question_type: 'yes_no', weight: 4, tags: ['backup', 'resilience'], help_text: 'Backups of information conducted, maintained, and tested.' },
      ],
    },
    {
      title: 'Detect (DE)',
      description: 'Anomaly detection and continuous monitoring',
      questions: [
        { id: 'nist_csf_de_01', framework: 'nist_csf', domain: 'operations_security', control_ref: 'DE', question: 'Are anomalies and events detected in a timely manner?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['detection', 'monitoring'], help_text: 'Anomalous activity detected in a timely manner.' },
        { id: 'nist_csf_de_02', framework: 'nist_csf', domain: 'operations_security', control_ref: 'DE', question: 'Is the network continuously monitored for security events?', question_type: 'yes_no', weight: 4, tags: ['monitoring', 'network'], help_text: 'The network is monitored to detect potential cybersecurity events.' },
        { id: 'nist_csf_de_03', framework: 'nist_csf', domain: 'operations_security', control_ref: 'DE', question: 'Are detection processes tested and validated?', question_type: 'yes_no', weight: 3, tags: ['detection', 'testing'], help_text: 'Detection processes and procedures tested.' },
      ],
    },
    {
      title: 'Respond & Recover (RS, RC)',
      description: 'Incident response and recovery planning',
      questions: [
        { id: 'nist_csf_rs_01', framework: 'nist_csf', domain: 'incident_management', control_ref: 'RS', question: 'Is there an incident response plan?', question_type: 'yes_no', weight: 5, tags: ['incident', 'response'], help_text: 'Response plan executed during or after a cybersecurity event.' },
        { id: 'nist_csf_rs_02', framework: 'nist_csf', domain: 'incident_management', control_ref: 'RS', question: 'Are incident response activities coordinated with stakeholders?', question_type: 'yes_no', weight: 3, tags: ['incident', 'communication'], help_text: 'Response activities coordinated with internal and external stakeholders.' },
        { id: 'nist_csf_rc_01', framework: 'nist_csf', domain: 'business_continuity', control_ref: 'RC', question: 'Is there a recovery plan that is regularly tested?', question_type: 'yes_no', weight: 5, tags: ['recovery', 'planning'], help_text: 'Recovery plan executed during or after a cybersecurity event.' },
        { id: 'nist_csf_rc_02', framework: 'nist_csf', domain: 'business_continuity', control_ref: 'RC', question: 'Are lessons learned incorporated into recovery improvements?', question_type: 'yes_no', weight: 3, tags: ['recovery', 'improvement'], help_text: 'Recovery planning improved by incorporating lessons learned.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// NIST 800-53 (~30 questions)
// ---------------------------------------------------------------------------

const NIST80053_BANK: FrameworkQuestionBank = {
  framework: 'nist_800_53',
  display_name: 'NIST 800-53',
  sections: [
    {
      title: 'Access Control (AC) & Identification (IA)',
      description: 'Access control policies and identification/authentication',
      questions: [
        { id: 'nist53_ac_01', framework: 'nist_800_53', domain: 'access_control', control_ref: 'AC', question: 'Is there a documented access control policy?', question_type: 'yes_no', weight: 5, tags: ['access', 'policy'], help_text: 'AC-1: Access control policy and procedures.' },
        { id: 'nist53_ac_02', framework: 'nist_800_53', domain: 'access_control', control_ref: 'AC', question: 'Is account management formally implemented?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['access', 'accounts'], help_text: 'AC-2: Account management including creation, activation, modification, review.' },
        { id: 'nist53_ac_03', framework: 'nist_800_53', domain: 'access_control', control_ref: 'AC', question: 'Is least privilege enforced across systems?', question_type: 'yes_no', weight: 4, tags: ['access', 'least_privilege'], help_text: 'AC-6: Employ least privilege principle.' },
        { id: 'nist53_ac_04', framework: 'nist_800_53', domain: 'access_control', control_ref: 'AC', question: 'Is separation of duties implemented?', question_type: 'yes_no', weight: 4, tags: ['access', 'separation'], help_text: 'AC-5: Separation of duties to prevent conflict of interest.' },
        { id: 'nist53_ia_01', framework: 'nist_800_53', domain: 'access_control', control_ref: 'IA', question: 'Is multi-factor authentication implemented?', question_type: 'yes_no', weight: 5, tags: ['authentication', 'mfa'], help_text: 'IA-2: Multi-factor authentication for organizational users.' },
      ],
    },
    {
      title: 'Awareness & Training (AT) & Audit (AU)',
      description: 'Security training and audit logging',
      questions: [
        { id: 'nist53_at_01', framework: 'nist_800_53', domain: 'human_resources_security', control_ref: 'AT', question: 'Is role-based security training provided?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['training', 'role_based'], help_text: 'AT-3: Role-based security and privacy training.' },
        { id: 'nist53_at_02', framework: 'nist_800_53', domain: 'human_resources_security', control_ref: 'AT', question: 'Are security awareness training records maintained?', question_type: 'yes_no', weight: 3, tags: ['training', 'records'], help_text: 'AT-4: Training records documentation and retention.' },
        { id: 'nist53_au_01', framework: 'nist_800_53', domain: 'operations_security', control_ref: 'AU', question: 'Are auditable events defined and logged?', question_type: 'yes_no', weight: 4, tags: ['audit', 'logging'], help_text: 'AU-2: Determine which events require auditing.' },
        { id: 'nist53_au_02', framework: 'nist_800_53', domain: 'operations_security', control_ref: 'AU', question: 'Are audit logs reviewed and analyzed?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['audit', 'review'], help_text: 'AU-6: Audit review, analysis, and reporting.' },
        { id: 'nist53_au_03', framework: 'nist_800_53', domain: 'operations_security', control_ref: 'AU', question: 'Are audit records protected from unauthorized access?', question_type: 'yes_no', weight: 4, tags: ['audit', 'protection'], help_text: 'AU-9: Protection of audit information.' },
      ],
    },
    {
      title: 'Configuration & Contingency (CM, CP)',
      description: 'Configuration management and contingency planning',
      questions: [
        { id: 'nist53_cm_01', framework: 'nist_800_53', domain: 'change_management', control_ref: 'CM', question: 'Are baseline configurations established and maintained?', question_type: 'yes_no', weight: 4, tags: ['configuration', 'baseline'], help_text: 'CM-2: Baseline configuration of the information system.' },
        { id: 'nist53_cm_02', framework: 'nist_800_53', domain: 'change_management', control_ref: 'CM', question: 'Is configuration change control formally managed?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 4, tags: ['configuration', 'change_control'], help_text: 'CM-3: Configuration change control process.' },
        { id: 'nist53_cp_01', framework: 'nist_800_53', domain: 'business_continuity', control_ref: 'CP', question: 'Is there a tested contingency plan?', question_type: 'yes_no', weight: 5, tags: ['contingency', 'planning'], help_text: 'CP-2: Contingency plan covering essential missions and functions.' },
        { id: 'nist53_cp_02', framework: 'nist_800_53', domain: 'business_continuity', control_ref: 'CP', question: 'How often is the contingency plan tested?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['contingency', 'testing'], help_text: 'CP-4: Contingency plan testing.' },
        { id: 'nist53_cp_03', framework: 'nist_800_53', domain: 'business_continuity', control_ref: 'CP', question: 'Are information system backups performed regularly?', question_type: 'yes_no', weight: 5, tags: ['backup', 'recovery'], help_text: 'CP-9: Information system backup.' },
      ],
    },
    {
      title: 'Incident Response & Risk (IR, RA)',
      description: 'Incident response and risk assessment',
      questions: [
        { id: 'nist53_ir_01', framework: 'nist_800_53', domain: 'incident_management', control_ref: 'IR', question: 'Is there an incident response policy and plan?', question_type: 'yes_no', weight: 5, tags: ['incident', 'policy'], help_text: 'IR-1, IR-8: Incident response policy and plan.' },
        { id: 'nist53_ir_02', framework: 'nist_800_53', domain: 'incident_management', control_ref: 'IR', question: 'Is there incident response training for personnel?', question_type: 'yes_no', weight: 3, tags: ['incident', 'training'], help_text: 'IR-2: Incident response training.' },
        { id: 'nist53_ir_03', framework: 'nist_800_53', domain: 'incident_management', control_ref: 'IR', question: 'How often are incident response procedures tested?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['incident', 'testing'], help_text: 'IR-3: Incident response testing.' },
        { id: 'nist53_ra_01', framework: 'nist_800_53', domain: 'risk_management', control_ref: 'RA', question: 'Is there a documented risk assessment policy?', question_type: 'yes_no', weight: 5, tags: ['risk', 'policy'], help_text: 'RA-1: Risk assessment policy and procedures.' },
        { id: 'nist53_ra_02', framework: 'nist_800_53', domain: 'operations_security', control_ref: 'RA', question: 'Are vulnerability scans conducted regularly?', question_type: 'frequency', options: FREQUENCY_OPTIONS, weight: 4, tags: ['vulnerability', 'scanning'], help_text: 'RA-5: Vulnerability monitoring and scanning.' },
      ],
    },
    {
      title: 'System & Physical Protection (SC, PE)',
      description: 'System communications and physical protection',
      questions: [
        { id: 'nist53_sc_01', framework: 'nist_800_53', domain: 'cryptography', control_ref: 'SC', question: 'Is cryptographic protection applied to data in transit?', question_type: 'yes_no', weight: 5, tags: ['encryption', 'transit'], help_text: 'SC-8: Transmission confidentiality and integrity.' },
        { id: 'nist53_sc_02', framework: 'nist_800_53', domain: 'network_security', control_ref: 'SC', question: 'Are boundary protection mechanisms implemented?', question_type: 'yes_no', weight: 4, tags: ['boundary', 'network'], help_text: 'SC-7: Boundary protection.' },
        { id: 'nist53_pe_01', framework: 'nist_800_53', domain: 'physical_security', control_ref: 'PE', question: 'Are physical access authorizations enforced?', question_type: 'yes_no', weight: 4, tags: ['physical', 'access'], help_text: 'PE-2: Physical access authorizations.' },
        { id: 'nist53_pe_02', framework: 'nist_800_53', domain: 'physical_security', control_ref: 'PE', question: 'Is physical access monitored (cameras, logs)?', question_type: 'yes_no', weight: 3, tags: ['physical', 'monitoring'], help_text: 'PE-6: Monitoring physical access.' },
        { id: 'nist53_pe_03', framework: 'nist_800_53', domain: 'physical_security', control_ref: 'PE', question: 'Are environmental protections in place (fire, flood, temperature)?', question_type: 'yes_no', weight: 3, tags: ['physical', 'environmental'], help_text: 'PE-13-15: Fire, temperature, water damage protection.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// PIPEDA (~15 questions)
// ---------------------------------------------------------------------------

const PIPEDA_BANK: FrameworkQuestionBank = {
  framework: 'pipeda',
  display_name: 'PIPEDA',
  sections: [
    {
      title: 'Accountability & Consent (Principles 1-3)',
      description: 'Organizational accountability and consent',
      questions: [
        { id: 'pipeda_acc_01', framework: 'pipeda', domain: 'privacy', control_ref: 'P1', question: 'Is there a designated individual accountable for PIPEDA compliance?', question_type: 'yes_no', weight: 5, tags: ['accountability', 'dpo'], help_text: 'Principle 1: Accountability for personal information.' },
        { id: 'pipeda_acc_02', framework: 'pipeda', domain: 'privacy', control_ref: 'P1', question: 'Are privacy policies and procedures documented?', question_type: 'yes_no', weight: 4, tags: ['policy', 'documentation'], help_text: 'Documented policies to give effect to privacy principles.' },
        { id: 'pipeda_con_01', framework: 'pipeda', domain: 'privacy', control_ref: 'P2', question: 'Are the purposes for collection identified before or at the time of collection?', question_type: 'yes_no', weight: 5, tags: ['purpose', 'identification'], help_text: 'Principle 2: Identifying purposes.' },
        { id: 'pipeda_con_02', framework: 'pipeda', domain: 'privacy', control_ref: 'P3', question: 'Is meaningful consent obtained for collection, use, and disclosure?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['consent', 'meaningful'], help_text: 'Principle 3: Knowledge and consent.' },
      ],
    },
    {
      title: 'Collection & Use (Principles 4-5)',
      description: 'Limiting collection and use of personal information',
      questions: [
        { id: 'pipeda_col_01', framework: 'pipeda', domain: 'privacy', control_ref: 'P4', question: 'Is personal information collection limited to identified purposes?', question_type: 'yes_no', weight: 4, tags: ['collection', 'limitation'], help_text: 'Principle 4: Limiting collection.' },
        { id: 'pipeda_use_01', framework: 'pipeda', domain: 'privacy', control_ref: 'P5', question: 'Is personal information only used/disclosed for the purposes it was collected?', question_type: 'yes_no', weight: 4, tags: ['use', 'limitation'], help_text: 'Principle 5: Limiting use, disclosure, and retention.' },
        { id: 'pipeda_use_02', framework: 'pipeda', domain: 'data_retention', control_ref: 'P5', question: 'Is there a retention schedule with deletion procedures?', question_type: 'yes_no', weight: 4, tags: ['retention', 'deletion'], help_text: 'Personal information retained only as long as necessary.' },
      ],
    },
    {
      title: 'Accuracy, Safeguards & Access (Principles 6-9)',
      description: 'Data accuracy, security safeguards, and individual access',
      questions: [
        { id: 'pipeda_acc_03', framework: 'pipeda', domain: 'privacy', control_ref: 'P6', question: 'Is personal information kept accurate and up-to-date?', question_type: 'yes_no', weight: 3, tags: ['accuracy', 'data_quality'], help_text: 'Principle 6: Accuracy.' },
        { id: 'pipeda_saf_01', framework: 'pipeda', domain: 'information_security', control_ref: 'P7', question: 'Are appropriate security safeguards in place for personal information?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['safeguards', 'security'], help_text: 'Principle 7: Safeguards proportional to sensitivity.' },
        { id: 'pipeda_saf_02', framework: 'pipeda', domain: 'human_resources_security', control_ref: 'P7', question: 'Are employees trained on privacy obligations?', question_type: 'yes_no', weight: 3, tags: ['training', 'privacy'], help_text: 'Staff awareness of privacy obligations and safeguards.' },
        { id: 'pipeda_opn_01', framework: 'pipeda', domain: 'privacy', control_ref: 'P8', question: 'Are privacy policies and practices readily available to the public?', question_type: 'yes_no', weight: 4, tags: ['openness', 'transparency'], help_text: 'Principle 8: Openness about policies and practices.' },
        { id: 'pipeda_acc_04', framework: 'pipeda', domain: 'privacy', control_ref: 'P9', question: 'Can individuals access and challenge the accuracy of their personal information?', question_type: 'yes_no', weight: 4, tags: ['access', 'rights'], help_text: 'Principle 9: Individual access.' },
        { id: 'pipeda_cha_01', framework: 'pipeda', domain: 'privacy', control_ref: 'P10', question: 'Is there a complaint handling process for privacy concerns?', question_type: 'yes_no', weight: 3, tags: ['complaints', 'challenge'], help_text: 'Principle 10: Challenging compliance.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// CCPA (~15 questions)
// ---------------------------------------------------------------------------

const CCPA_BANK: FrameworkQuestionBank = {
  framework: 'ccpa',
  display_name: 'CCPA',
  sections: [
    {
      title: 'Consumer Rights',
      description: 'Right to know, delete, and opt-out',
      questions: [
        { id: 'ccpa_rights_01', framework: 'ccpa', domain: 'privacy', control_ref: 'Rights', question: 'Can consumers request information about data collected about them?', question_type: 'yes_no', weight: 5, tags: ['rights', 'access'], help_text: 'Right to know what personal information is collected.' },
        { id: 'ccpa_rights_02', framework: 'ccpa', domain: 'privacy', control_ref: 'Rights', question: 'Can consumers request deletion of their personal information?', question_type: 'yes_no', weight: 5, tags: ['rights', 'deletion'], help_text: 'Right to request deletion of personal information.' },
        { id: 'ccpa_rights_03', framework: 'ccpa', domain: 'privacy', control_ref: 'Rights', question: 'Is there a "Do Not Sell My Personal Information" mechanism?', question_type: 'yes_no', weight: 5, tags: ['rights', 'opt_out'], help_text: 'Right to opt-out of sale of personal information.' },
        { id: 'ccpa_rights_04', framework: 'ccpa', domain: 'privacy', control_ref: 'Rights', question: 'Can consumers correct inaccurate personal information?', question_type: 'yes_no', weight: 4, tags: ['rights', 'correction'], help_text: 'CPRA right to correct inaccurate personal information.' },
        { id: 'ccpa_rights_05', framework: 'ccpa', domain: 'privacy', control_ref: 'Rights', question: 'Are consumers protected from discrimination for exercising their rights?', question_type: 'yes_no', weight: 4, tags: ['rights', 'non_discrimination'], help_text: 'Right to non-discrimination for exercising privacy rights.' },
      ],
    },
    {
      title: 'Notice & Transparency',
      description: 'Privacy notices and disclosures',
      questions: [
        { id: 'ccpa_notice_01', framework: 'ccpa', domain: 'privacy', control_ref: 'Notice', question: 'Is there a CCPA-compliant privacy policy?', question_type: 'yes_no', weight: 5, tags: ['notice', 'privacy_policy'], help_text: 'Privacy policy updated at least annually with required disclosures.' },
        { id: 'ccpa_notice_02', framework: 'ccpa', domain: 'privacy', control_ref: 'Notice', question: 'Are categories of personal information collected disclosed?', question_type: 'yes_no', weight: 4, tags: ['notice', 'categories'], help_text: 'Disclosure of categories of PI collected and business purpose.' },
        { id: 'ccpa_notice_03', framework: 'ccpa', domain: 'privacy', control_ref: 'Notice', question: 'Is notice at collection provided before or at the point of collection?', question_type: 'yes_no', weight: 4, tags: ['notice', 'collection'], help_text: 'Notice at or before the point of personal information collection.' },
      ],
    },
    {
      title: 'Data Handling & Service Providers',
      description: 'Data practices and third-party management',
      questions: [
        { id: 'ccpa_data_01', framework: 'ccpa', domain: 'privacy', control_ref: 'Data', question: 'Is sensitive personal information identified and handled with additional protections?', question_type: 'yes_no', weight: 4, tags: ['sensitive', 'data'], help_text: 'CPRA provisions for sensitive personal information.' },
        { id: 'ccpa_data_02', framework: 'ccpa', domain: 'data_retention', control_ref: 'Data', question: 'Are retention periods defined for each category of personal information?', question_type: 'yes_no', weight: 3, tags: ['retention', 'categories'], help_text: 'Disclose retention periods for each category of PI.' },
        { id: 'ccpa_sp_01', framework: 'ccpa', domain: 'supplier_relationships', control_ref: 'SP', question: 'Are service provider agreements in place with CCPA-required provisions?', question_type: 'yes_no', weight: 5, tags: ['service_providers', 'contracts'], help_text: 'Written agreements prohibiting SPs from selling/sharing PI.' },
        { id: 'ccpa_sp_02', framework: 'ccpa', domain: 'supplier_relationships', control_ref: 'SP', question: 'Are third-party data sharing practices documented?', question_type: 'yes_no', weight: 4, tags: ['third_party', 'sharing'], help_text: 'Documentation of all third parties receiving personal information.' },
        { id: 'ccpa_sec_01', framework: 'ccpa', domain: 'information_security', control_ref: 'Security', question: 'Are reasonable security measures in place to protect personal information?', question_type: 'maturity', options: MATURITY_OPTIONS, weight: 5, tags: ['security', 'reasonable'], help_text: 'Implement reasonable security procedures and practices.' },
        { id: 'ccpa_ver_01', framework: 'ccpa', domain: 'privacy', control_ref: 'Verification', question: 'Is there a verification process for consumer requests?', question_type: 'yes_no', weight: 3, tags: ['verification', 'requests'], help_text: 'Process to verify identity of consumer making a request.' },
      ],
    },
  ],
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const CONTROL_QUESTION_BANKS: FrameworkQuestionBank[] = [
  ISO27001_BANK,
  SOC2_BANK,
  GDPR_BANK,
  HIPAA_BANK,
  PCIDSS_BANK,
  NIST_CSF_BANK,
  NIST80053_BANK,
  PIPEDA_BANK,
  CCPA_BANK,
]

export function getQuestionBankForFramework(framework: string): FrameworkQuestionBank | undefined {
  return CONTROL_QUESTION_BANKS.find(b => b.framework === framework)
}

export function getQuestionsForFrameworks(frameworks: string[]): FrameworkQuestionBank[] {
  return CONTROL_QUESTION_BANKS.filter(b => frameworks.includes(b.framework))
}

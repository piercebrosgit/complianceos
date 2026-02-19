import type { ChecklistTemplateItem, ProcessFrequency } from '@/types/grc-process';

export interface GrcProcessTemplate {
  title: string;
  frequency: ProcessFrequency;
  category: string;
  checklist_template: ChecklistTemplateItem[];
}

export const GRC_PROCESS_TEMPLATES: GrcProcessTemplate[] = [
  // Daily (3)
  {
    title: 'Security Log Review',
    frequency: 'daily',
    category: 'Security Operations',
    checklist_template: [
      { label: 'Review SIEM alerts and triage critical events', required: true },
      { label: 'Check firewall and IDS/IPS logs for anomalies', required: true },
      { label: 'Verify endpoint protection status across fleet', required: true },
      { label: 'Document findings and escalate as needed', required: false },
    ],
  },
  {
    title: 'Incident Queue Check',
    frequency: 'daily',
    category: 'Security Operations',
    checklist_template: [
      { label: 'Review open incident tickets and update statuses', required: true },
      { label: 'Prioritize and assign unassigned incidents', required: true },
      { label: 'Follow up on SLA-approaching incidents', required: true },
    ],
  },
  {
    title: 'Backup Verification',
    frequency: 'daily',
    category: 'IT Operations',
    checklist_template: [
      { label: 'Verify all scheduled backups completed successfully', required: true },
      { label: 'Check backup integrity logs for errors', required: true },
      { label: 'Confirm offsite replication status', required: false },
    ],
  },
  // Weekly (4)
  {
    title: 'Vulnerability Scan Review',
    frequency: 'weekly',
    category: 'Vulnerability Management',
    checklist_template: [
      { label: 'Review new vulnerability scan results', required: true },
      { label: 'Prioritize critical and high vulnerabilities', required: true },
      { label: 'Assign remediation tasks to asset owners', required: true },
      { label: 'Verify completed remediations from prior week', required: true },
      { label: 'Update vulnerability tracking dashboard', required: false },
    ],
  },
  {
    title: 'Access Review Queue',
    frequency: 'weekly',
    category: 'Identity & Access',
    checklist_template: [
      { label: 'Review new access requests and approvals', required: true },
      { label: 'Check for terminated employee accounts still active', required: true },
      { label: 'Audit privileged access changes', required: true },
      { label: 'Verify MFA compliance for critical systems', required: false },
    ],
  },
  {
    title: 'Policy Exception Review',
    frequency: 'weekly',
    category: 'Policy Management',
    checklist_template: [
      { label: 'Review active policy exceptions nearing expiration', required: true },
      { label: 'Evaluate new exception requests', required: true },
      { label: 'Document compensating controls for approved exceptions', required: true },
    ],
  },
  {
    title: 'Change Management Review',
    frequency: 'weekly',
    category: 'Change Management',
    checklist_template: [
      { label: 'Review upcoming change requests', required: true },
      { label: 'Assess change impact and risk levels', required: true },
      { label: 'Verify rollback plans are documented', required: true },
      { label: 'Confirm post-implementation reviews for completed changes', required: false },
    ],
  },
  // Monthly (4)
  {
    title: 'Risk Register Review',
    frequency: 'monthly',
    category: 'Risk Management',
    checklist_template: [
      { label: 'Review and update risk register entries', required: true },
      { label: 'Assess new risks identified during the month', required: true },
      { label: 'Verify risk treatment plans are on track', required: true },
      { label: 'Update risk ratings based on new information', required: true },
      { label: 'Report significant risk changes to leadership', required: false },
    ],
  },
  {
    title: 'Compliance Dashboard Review',
    frequency: 'monthly',
    category: 'Compliance',
    checklist_template: [
      { label: 'Review compliance metrics and KPIs', required: true },
      { label: 'Identify compliance gaps and remediation progress', required: true },
      { label: 'Verify evidence collection is up to date', required: true },
      { label: 'Update compliance status for each framework', required: false },
    ],
  },
  {
    title: 'Vendor Scorecard Update',
    frequency: 'monthly',
    category: 'Third Party Risk',
    checklist_template: [
      { label: 'Collect vendor performance data for the month', required: true },
      { label: 'Update vendor risk scores', required: true },
      { label: 'Review SLA compliance for critical vendors', required: true },
      { label: 'Flag vendors requiring escalation', required: false },
    ],
  },
  {
    title: 'Security Metrics Reporting',
    frequency: 'monthly',
    category: 'Security Operations',
    checklist_template: [
      { label: 'Compile security incident statistics', required: true },
      { label: 'Calculate mean time to detect and respond metrics', required: true },
      { label: 'Review patching compliance rates', required: true },
      { label: 'Prepare security posture summary', required: true },
      { label: 'Distribute report to stakeholders', required: false },
    ],
  },
  // Quarterly (4)
  {
    title: 'Business Continuity Test',
    frequency: 'quarterly',
    category: 'Business Continuity',
    checklist_template: [
      { label: 'Select BC scenario for testing', required: true },
      { label: 'Notify participants and schedule tabletop exercise', required: true },
      { label: 'Execute business continuity test', required: true },
      { label: 'Document lessons learned and gaps', required: true },
      { label: 'Update BC plan with improvements', required: false },
    ],
  },
  {
    title: 'Disaster Recovery Test',
    frequency: 'quarterly',
    category: 'Business Continuity',
    checklist_template: [
      { label: 'Define DR test scope and objectives', required: true },
      { label: 'Execute failover test for critical systems', required: true },
      { label: 'Verify RTO and RPO targets are met', required: true },
      { label: 'Test data restoration from backups', required: true },
      { label: 'Document results and update DR procedures', required: false },
    ],
  },
  {
    title: 'Penetration Test Review',
    frequency: 'quarterly',
    category: 'Security Testing',
    checklist_template: [
      { label: 'Review penetration test findings report', required: true },
      { label: 'Prioritize findings by severity and exploitability', required: true },
      { label: 'Assign remediation owners and deadlines', required: true },
      { label: 'Verify fixes from previous test findings', required: true },
    ],
  },
  {
    title: 'Board Risk Report',
    frequency: 'quarterly',
    category: 'Risk Management',
    checklist_template: [
      { label: 'Compile top risks and risk appetite status', required: true },
      { label: 'Summarize security incidents and trends', required: true },
      { label: 'Report compliance posture across frameworks', required: true },
      { label: 'Highlight emerging threats and industry changes', required: true },
      { label: 'Prepare executive presentation', required: false },
    ],
  },
  // Semi-Annual (3)
  {
    title: 'Policy Comprehensive Review',
    frequency: 'semi_annual',
    category: 'Policy Management',
    checklist_template: [
      { label: 'Review all policies for currency and relevance', required: true },
      { label: 'Identify policies requiring updates', required: true },
      { label: 'Verify policy acknowledgement completion rates', required: true },
      { label: 'Update policy distribution and training materials', required: false },
    ],
  },
  {
    title: 'Vendor Deep-Dive Assessment',
    frequency: 'semi_annual',
    category: 'Third Party Risk',
    checklist_template: [
      { label: 'Request updated SOC 2 or security certifications', required: true },
      { label: 'Conduct detailed security questionnaire for critical vendors', required: true },
      { label: 'Review vendor incident history and response capabilities', required: true },
      { label: 'Assess vendor financial stability', required: true },
      { label: 'Update vendor risk tier classifications', required: false },
    ],
  },
  {
    title: 'Training Program Update',
    frequency: 'semi_annual',
    category: 'Security Awareness',
    checklist_template: [
      { label: 'Review training completion rates and effectiveness', required: true },
      { label: 'Update training content for new threats and policies', required: true },
      { label: 'Plan phishing simulation campaigns', required: true },
      { label: 'Identify role-specific training needs', required: false },
    ],
  },
  // Annual (5)
  {
    title: 'Full Risk Assessment',
    frequency: 'annual',
    category: 'Risk Management',
    checklist_template: [
      { label: 'Conduct comprehensive asset inventory update', required: true },
      { label: 'Perform threat and vulnerability assessment', required: true },
      { label: 'Calculate risk scores for all identified risks', required: true },
      { label: 'Define risk treatment plans for unacceptable risks', required: true },
      { label: 'Present risk assessment results to leadership', required: true },
      { label: 'Update risk appetite and tolerance statements', required: false },
    ],
  },
  {
    title: 'Compliance Audit Prep',
    frequency: 'annual',
    category: 'Compliance',
    checklist_template: [
      { label: 'Review audit scope and objectives with auditors', required: true },
      { label: 'Prepare evidence packages for each control area', required: true },
      { label: 'Conduct internal pre-audit assessment', required: true },
      { label: 'Remediate identified gaps before audit', required: true },
      { label: 'Brief stakeholders on audit timeline and expectations', required: true },
      { label: 'Schedule audit kickoff meeting', required: false },
    ],
  },
  {
    title: 'Policy Suite Annual Review',
    frequency: 'annual',
    category: 'Policy Management',
    checklist_template: [
      { label: 'Review and update information security policy', required: true },
      { label: 'Review all supporting policies and standards', required: true },
      { label: 'Ensure alignment with regulatory changes', required: true },
      { label: 'Obtain leadership approval for policy updates', required: true },
      { label: 'Republish and redistribute updated policies', required: false },
    ],
  },
  {
    title: 'Business Impact Analysis',
    frequency: 'annual',
    category: 'Business Continuity',
    checklist_template: [
      { label: 'Identify and prioritize critical business processes', required: true },
      { label: 'Determine RTO and RPO for each process', required: true },
      { label: 'Assess dependencies and single points of failure', required: true },
      { label: 'Calculate financial and operational impact', required: true },
      { label: 'Update continuity strategies and resource requirements', required: false },
    ],
  },
  {
    title: 'Insurance Review',
    frequency: 'annual',
    category: 'Risk Management',
    checklist_template: [
      { label: 'Review cyber insurance policy coverage and limits', required: true },
      { label: 'Assess coverage adequacy against current risk profile', required: true },
      { label: 'Verify policy exclusions and notification requirements', required: true },
      { label: 'Negotiate renewal terms with broker', required: false },
    ],
  },
];

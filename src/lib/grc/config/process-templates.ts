export interface ProcessTemplate {
  name: string
  description: string
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual'
  category: string
  checklist: string[]
}

export const PROCESS_TEMPLATES: ProcessTemplate[] = [
  {
    name: 'Daily Security Log Review',
    description: 'Review security logs and alerts from SIEM and security tools.',
    frequency: 'daily',
    category: 'security',
    checklist: [
      'Review SIEM alerts from last 24 hours',
      'Check failed login attempts',
      'Review firewall/IDS alerts',
      'Document any anomalies',
      'Escalate incidents as needed',
    ],
  },
  {
    name: 'Weekly Vulnerability Scan Review',
    description: 'Review automated vulnerability scan results and prioritize remediation.',
    frequency: 'weekly',
    category: 'security',
    checklist: [
      'Review new vulnerabilities from scans',
      'Prioritize by severity (critical/high/medium/low)',
      'Assign remediation tasks',
      'Verify patches for prior findings',
      'Update vulnerability register',
    ],
  },
  {
    name: 'Monthly Access Review',
    description: 'Review user access rights to ensure least privilege.',
    frequency: 'monthly',
    category: 'compliance',
    checklist: [
      'Export current user access list',
      'Compare against HR active employee list',
      'Identify terminated employees with active accounts',
      'Review privileged access accounts',
      'Remove/adjust inappropriate access',
      'Document review completion',
    ],
  },
  {
    name: 'Quarterly Risk Assessment',
    description: 'Perform periodic risk assessment and update the risk register.',
    frequency: 'quarterly',
    category: 'risk',
    checklist: [
      'Review current risk register',
      'Identify new threats and vulnerabilities',
      'Reassess risk ratings',
      'Review effectiveness of controls',
      'Update risk treatment plans',
      'Report to management',
    ],
  },
  {
    name: 'Semi-Annual BCP/DRP Test',
    description: 'Test business continuity and disaster recovery plans.',
    frequency: 'semi_annual',
    category: 'audit',
    checklist: [
      'Select test scenario',
      'Notify participants',
      'Execute tabletop or functional test',
      'Document results and gaps',
      'Update plans based on findings',
      'Submit report to management',
    ],
  },
  {
    name: 'Annual ISMS Management Review',
    description: 'Comprehensive management review of the ISMS as required by ISO 27001.',
    frequency: 'annual',
    category: 'compliance',
    checklist: [
      'Review ISMS policy and objectives',
      'Review audit results and findings',
      'Review incident reports and trends',
      'Review risk assessment results',
      'Review compliance status',
      'Review resource adequacy',
      'Review improvement opportunities',
      'Document management decisions',
      'Update ISMS as needed',
    ],
  },
  {
    name: 'Annual Penetration Test',
    description: 'Conduct or oversee annual penetration testing of critical systems.',
    frequency: 'annual',
    category: 'security',
    checklist: [
      'Define scope and rules of engagement',
      'Select/engage testing firm',
      'Coordinate testing window',
      'Monitor testing progress',
      'Review findings report',
      'Create remediation plan',
      'Track remediation to completion',
      'Retest critical findings',
    ],
  },
  {
    name: 'Monthly Policy Review Check',
    description: 'Check for policies approaching their review date.',
    frequency: 'monthly',
    category: 'compliance',
    checklist: [
      'Check policy review dates for next 60 days',
      'Notify policy owners of upcoming reviews',
      'Track overdue policy reviews',
      'Escalate overdue reviews to management',
    ],
  },
  {
    name: 'Quarterly Vendor Assessment',
    description: 'Review critical vendor security posture and compliance.',
    frequency: 'quarterly',
    category: 'risk',
    checklist: [
      'Review critical vendor list',
      'Check vendor certifications/compliance status',
      'Review vendor incident reports',
      'Assess vendor SLA performance',
      'Update vendor risk ratings',
      'Follow up on vendor remediation items',
    ],
  },
  {
    name: 'Annual Security Awareness Training',
    description: 'Conduct organization-wide security awareness training.',
    frequency: 'annual',
    category: 'hr',
    checklist: [
      'Update training content for current threats',
      'Schedule training sessions',
      'Track attendance/completion',
      'Conduct post-training assessment',
      'Document completion rates',
      'Follow up with non-completers',
      'Report results to management',
    ],
  },
]

export type RiskCategory = 'operational' | 'compliance' | 'security' | 'financial' | 'strategic' | 'vendor' | 'legal';

export type RiskSourceType = 'vendor_assessment' | 'compliance_gap' | 'change_event' | 'contract_non_compliance' | 'manual';

export type RiskStatus = 'open' | 'mitigating' | 'accepted' | 'transferred' | 'closed';

export type MitigationStatus = 'not_started' | 'in_progress' | 'completed' | 'not_applicable';

export const LIKELIHOOD_LABELS: Record<number, string> = {
  1: 'Rare',
  2: 'Unlikely',
  3: 'Possible',
  4: 'Likely',
  5: 'Almost Certain',
};

export const IMPACT_LABELS: Record<number, string> = {
  1: 'Negligible',
  2: 'Minor',
  3: 'Moderate',
  4: 'Major',
  5: 'Catastrophic',
};

export function getRiskLevel(score: number): 'critical' | 'high' | 'medium' | 'low' {
  if (score >= 20) return 'critical';
  if (score >= 12) return 'high';
  if (score >= 6) return 'medium';
  return 'low';
}

export function getRiskLevelColor(level: string): string {
  switch (level) {
    case 'critical':
      return 'bg-destructive/10 text-destructive';
    case 'high':
      return 'bg-warning-subtle-bg text-warning-subtle-text';
    case 'medium':
      return 'bg-brand-subtle-bg text-brand-subtle-text';
    case 'low':
      return 'bg-success-subtle-bg text-success-subtle-text';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

export interface RiskEntry {
  id: string;
  org_id: string;
  title: string;
  description: string | null;
  category: RiskCategory;
  source_type: RiskSourceType | null;
  source_id: string | null;
  likelihood: number;
  impact: number;
  risk_score: number;
  status: RiskStatus;
  mitigation_plan: string | null;
  mitigation_status: MitigationStatus;
  owner_id: string | null;
  due_date: string | null;
  review_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  profiles?: { id: string; display_name: string } | null;
}

export interface RiskSnapshot {
  id: string;
  org_id: string;
  snapshot_date: string;
  total_risks: number;
  open_risks: number;
  critical_risks: number;
  high_risks: number;
  medium_risks: number;
  low_risks: number;
  avg_risk_score: number;
  by_category: Record<string, number>;
  created_at: string;
}

export interface HeatmapCell {
  likelihood: number;
  impact: number;
  count: number;
  risks: RiskEntry[];
}

export const RISK_CATEGORIES: { value: RiskCategory; label: string }[] = [
  { value: 'operational', label: 'Operational' },
  { value: 'compliance', label: 'Compliance' },
  { value: 'security', label: 'Security' },
  { value: 'financial', label: 'Financial' },
  { value: 'strategic', label: 'Strategic' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'legal', label: 'Legal' },
];

export const RISK_STATUSES: { value: RiskStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'mitigating', label: 'Mitigating' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'transferred', label: 'Transferred' },
  { value: 'closed', label: 'Closed' },
];

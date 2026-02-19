export type ProcessFrequency =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'semi_annual'
  | 'annual';

export type ProcessRunStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'overdue'
  | 'skipped';

export interface ChecklistTemplateItem {
  label: string;
  description?: string;
  required: boolean;
}

export interface ChecklistStateItem {
  label: string;
  checked: boolean;
  checked_by?: string;
  checked_at?: string;
  notes?: string;
}

export interface GrcProcess {
  id: string;
  org_id: string;
  title: string;
  description: string | null;
  frequency: ProcessFrequency;
  category: string | null;
  checklist_template: ChecklistTemplateItem[];
  owner_id: string | null;
  is_template: boolean;
  next_due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GrcProcessRun {
  id: string;
  process_id: string;
  org_id: string;
  period_label: string;
  status: ProcessRunStatus;
  checklist_state: ChecklistStateItem[];
  started_at: string | null;
  completed_at: string | null;
  completed_by: string | null;
  due_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface GrcProcessWithRuns extends GrcProcess {
  runs: GrcProcessRun[];
}

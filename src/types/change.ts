import type { Json } from '@/lib/supabase/database.types';

export type ChangeSourceType = 'regulatory_feed' | 'news_api' | 'legal_database' | 'internal' | 'manual';
export type ChangeEventType = 'regulatory_update' | 'legal_change' | 'industry_standard' | 'internal_change' | 'vendor_change' | 'org_restructure';
export type ChangeSeverity = 'critical' | 'high' | 'medium' | 'low' | 'informational';
export type ChangeEventStatus = 'new' | 'acknowledged' | 'in_progress' | 'resolved' | 'dismissed';
export type ImpactAction = 'none' | 'auto_updated' | 'manual_update' | 'dismissed' | 'review_requested';

export interface ChangeSource {
  id: string;
  org_id: string;
  name: string;
  source_type: ChangeSourceType;
  config: Json;
  domains: string[];
  is_active: boolean;
  last_scanned_at: string | null;
  scan_frequency: 'hourly' | 'daily' | 'weekly' | 'manual';
  created_at: string;
}

export interface ChangeEvent {
  id: string;
  org_id: string;
  source_id: string | null;
  event_type: ChangeEventType;
  title: string;
  summary: string | null;
  details: string | null;
  source_url: string | null;
  affected_domains: string[];
  severity: ChangeSeverity;
  status: ChangeEventStatus;
  detected_at: string;
  acknowledged_by: string | null;
  resolved_at: string | null;
  created_at: string;
  // Joined
  source?: ChangeSource;
  change_impacts?: ChangeImpact[];
}

export interface ChangeImpact {
  id: string;
  change_event_id: string;
  policy_id: string;
  impact_summary: string | null;
  affected_sections: string[];
  action_taken: ImpactAction;
  action_by: string | null;
  action_at: string | null;
  created_at: string;
  // Joined
  policy?: { id: string; title: string; status: string };
}

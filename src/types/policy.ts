import type { Json } from '@/lib/supabase/database.types';

// Policy status lifecycle
export type PolicyStatus = 'draft' | 'in_review' | 'approved' | 'published' | 'needs_update' | 'retired';

// Department
export interface Department {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  policy_domains: string[];
  created_at: string;
  updated_at: string;
}

// Policy
export interface Policy {
  id: string;
  org_id: string;
  department_id: string;
  domain: string;
  title: string;
  description: string | null;
  status: PolicyStatus;
  version: number;
  owner_id: string;
  reviewer_id: string | null;
  compliance_frameworks: string[];
  policy_profile: Json;
  review_cycle_days: number;
  last_reviewed_at: string | null;
  next_review_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  department?: Department;
  owner?: { id: string; display_name: string };
  reviewer?: { id: string; display_name: string } | null;
  policy_documents?: PolicyDocument[];
}

// Policy Document (join table row)
export interface PolicyDocument {
  id: string;
  policy_id: string;
  document_id: string;
  document_role: string;
  order_index: number;
  is_required: boolean;
  created_at: string;
  // Joined
  documents?: { id: string; title: string; status: string; doc_type: string };
}

// Policy Review
export interface PolicyReview {
  id: string;
  policy_id: string;
  initiated_by: string;
  reviewer_id: string;
  status: 'pending' | 'in_progress' | 'approved' | 'changes_requested' | 'rejected';
  review_type: 'initial' | 'periodic' | 'change_triggered' | 'manual';
  trigger_event_id: string | null;
  summary: string | null;
  completed_at: string | null;
  created_at: string;
  // Joined
  initiator?: { id: string; display_name: string };
  reviewer?: { id: string; display_name: string };
}

// Review Comment
export interface ReviewComment {
  id: string;
  review_id: string;
  document_id: string | null;
  section_id: string | null;
  author_id: string;
  content: string;
  is_resolved: boolean;
  resolved_by: string | null;
  created_at: string;
  // Joined
  author?: { id: string; display_name: string };
}

// Audit Log Entry
export interface AuditLogEntry {
  id: string;
  org_id: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: Json;
  ip_address: string | null;
  created_at: string;
  // Joined
  user?: { id: string; display_name: string };
}

// Document roles within a policy
export const DOCUMENT_ROLES = [
  'policy-statement',
  'procedures',
  'guidelines',
  'checklist',
  'form',
  'training',
  'appendix',
] as const;

export type DocumentRole = (typeof DOCUMENT_ROLES)[number] | string;

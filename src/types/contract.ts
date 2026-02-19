import type { Json } from '@/lib/supabase/database.types';

// Contract type
export type ContractType =
  | 'client'
  | 'third_party'
  | 'employee'
  | 'contractor'
  | 'nda'
  | 'sla'
  | 'dpa'
  | 'other';

// Contract status lifecycle
export type ContractStatus =
  | 'draft'
  | 'negotiation'
  | 'pending_signature'
  | 'active'
  | 'expired'
  | 'terminated'
  | 'renewed';

// Clause redline status
export type ClauseStatus =
  | 'original'
  | 'proposed'
  | 'accepted'
  | 'rejected'
  | 'counter_proposed';

// Risk level
export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'none';

// Comparison target type
export type ComparedAgainstType = 'regulation' | 'standard' | 'policy' | 'template';

// Clause types
export type ClauseType =
  | 'liability'
  | 'indemnification'
  | 'termination'
  | 'confidentiality'
  | 'ip_ownership'
  | 'warranty'
  | 'force_majeure'
  | 'governing_law'
  | 'dispute_resolution'
  | 'payment_terms'
  | 'data_protection'
  | 'non_compete'
  | 'non_solicitation'
  | 'assignment'
  | 'amendment'
  | 'notice'
  | 'insurance'
  | 'compliance'
  | 'other';

// Party in a contract
export interface ContractParty {
  name: string;
  role: string; // e.g. 'buyer', 'seller', 'employer', 'employee'
  email?: string;
  organization?: string;
}

// Contract
export interface Contract {
  id: string;
  org_id: string;
  document_id: string | null;
  contract_type: ContractType;
  title: string;
  status: ContractStatus;
  parties: ContractParty[];
  effective_date: string | null;
  expiration_date: string | null;
  auto_renew: boolean;
  renewal_notice_days: number | null;
  renewal_terms: string | null;
  value_amount: number | null;
  value_currency: string | null;
  key_terms: Json;
  owner_id: string;
  department_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  owner?: { id: string; display_name: string };
  department?: { id: string; name: string };
  documents?: { id: string; title: string; status: string } | null;
}

// Contract clause
export interface ContractClause {
  id: string;
  contract_id: string;
  section_id: string | null;
  clause_type: ClauseType;
  original_text: string;
  proposed_text: string | null;
  status: ClauseStatus;
  proposed_by: string | null;
  reviewed_by: string | null;
  risk_level: RiskLevel;
  ai_analysis: Json;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  proposer?: { id: string; display_name: string } | null;
  reviewer?: { id: string; display_name: string } | null;
}

// Contract comparison
export interface ContractComparison {
  id: string;
  contract_id: string;
  org_id: string;
  compared_against_type: ComparedAgainstType;
  compared_against_id: string | null;
  findings: Json;
  risk_score: number | null;
  non_compliant_clauses: Json;
  recommendations: Json;
  created_by: string;
  created_at: string;
  // Joined
  creator?: { id: string; display_name: string };
}

// Constants
export const CONTRACT_TYPES: { value: ContractType; label: string }[] = [
  { value: 'client', label: 'Client Agreement' },
  { value: 'third_party', label: 'Third Party' },
  { value: 'employee', label: 'Employment' },
  { value: 'contractor', label: 'Contractor' },
  { value: 'nda', label: 'NDA' },
  { value: 'sla', label: 'SLA' },
  { value: 'dpa', label: 'DPA' },
  { value: 'other', label: 'Other' },
];

export const CONTRACT_STATUSES: { value: ContractStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'pending_signature', label: 'Pending Signature' },
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
  { value: 'terminated', label: 'Terminated' },
  { value: 'renewed', label: 'Renewed' },
];

export const CLAUSE_TYPES: { value: ClauseType; label: string }[] = [
  { value: 'liability', label: 'Liability' },
  { value: 'indemnification', label: 'Indemnification' },
  { value: 'termination', label: 'Termination' },
  { value: 'confidentiality', label: 'Confidentiality' },
  { value: 'ip_ownership', label: 'IP Ownership' },
  { value: 'warranty', label: 'Warranty' },
  { value: 'force_majeure', label: 'Force Majeure' },
  { value: 'governing_law', label: 'Governing Law' },
  { value: 'dispute_resolution', label: 'Dispute Resolution' },
  { value: 'payment_terms', label: 'Payment Terms' },
  { value: 'data_protection', label: 'Data Protection' },
  { value: 'non_compete', label: 'Non-Compete' },
  { value: 'non_solicitation', label: 'Non-Solicitation' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'amendment', label: 'Amendment' },
  { value: 'notice', label: 'Notice' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'compliance', label: 'Compliance' },
  { value: 'other', label: 'Other' },
];

export const RISK_LEVELS: { value: RiskLevel; label: string; color: string }[] = [
  { value: 'critical', label: 'Critical', color: 'bg-destructive text-destructive-foreground' },
  { value: 'high', label: 'High', color: 'bg-warning-subtle-bg text-warning-subtle-text' },
  { value: 'medium', label: 'Medium', color: 'bg-brand-subtle-bg text-brand-subtle-text' },
  { value: 'low', label: 'Low', color: 'bg-success-subtle-bg text-success-subtle-text' },
  { value: 'none', label: 'None', color: 'bg-muted text-muted-foreground' },
];

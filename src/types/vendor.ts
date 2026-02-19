export type VendorCategory =
  | 'technology'
  | 'cloud_infrastructure'
  | 'saas'
  | 'security'
  | 'professional_services'
  | 'financial'
  | 'legal'
  | 'hr'
  | 'facilities'
  | 'marketing'
  | 'data_processing'
  | 'other';

export type VendorCriticality = 'critical' | 'high' | 'medium' | 'low';

export type VendorStatus = 'active' | 'under_review' | 'approved' | 'suspended' | 'terminated';

export type VendorAssessmentType = 'initial' | 'periodic' | 'incident_triggered';

export type VendorAssessmentStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export type VendorRiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'none';

export interface VendorContact {
  name: string;
  email?: string;
  phone?: string;
  title?: string;
}

export interface AssessmentFinding {
  id: string;
  category: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  recommendation: string;
}

export interface WebsiteScanResults {
  scanned_at: string;
  security_page: boolean;
  trust_page: boolean;
  privacy_policy: boolean;
  soc2: boolean;
  iso27001: boolean;
  incident_response: boolean;
  overall_score: number;
  details: { label: string; found: boolean; url?: string; notes?: string }[];
}

export interface SecurityMaterial {
  name: string;
  type: string;
  url?: string;
  verified: boolean;
  notes?: string;
}

export interface Vendor {
  id: string;
  org_id: string;
  name: string;
  website_url: string | null;
  category: VendorCategory;
  criticality: VendorCriticality;
  status: VendorStatus;
  primary_contact: VendorContact;
  contract_id: string | null;
  department_id: string | null;
  description: string | null;
  tags: string[];
  last_assessed_at: string | null;
  next_assessment_due: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  contracts?: { id: string; title: string } | null;
  departments?: { id: string; name: string } | null;
  profiles?: { id: string; display_name: string } | null;
}

export interface VendorAssessment {
  id: string;
  vendor_id: string;
  org_id: string;
  assessment_type: VendorAssessmentType;
  status: VendorAssessmentStatus;
  risk_score: number | null;
  risk_level: VendorRiskLevel | null;
  findings: AssessmentFinding[];
  website_scan_results: WebsiteScanResults | null;
  security_materials: SecurityMaterial[];
  report_document_id: string | null;
  assessed_by: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const VENDOR_CATEGORIES: { value: VendorCategory; label: string }[] = [
  { value: 'technology', label: 'Technology' },
  { value: 'cloud_infrastructure', label: 'Cloud Infrastructure' },
  { value: 'saas', label: 'SaaS' },
  { value: 'security', label: 'Security' },
  { value: 'professional_services', label: 'Professional Services' },
  { value: 'financial', label: 'Financial' },
  { value: 'legal', label: 'Legal' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'facilities', label: 'Facilities' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'data_processing', label: 'Data Processing' },
  { value: 'other', label: 'Other' },
];

export const VENDOR_CRITICALITIES: { value: VendorCriticality; label: string; color: string }[] = [
  { value: 'critical', label: 'Critical', color: 'bg-destructive/10 text-destructive' },
  { value: 'high', label: 'High', color: 'bg-warning-subtle-bg text-warning-subtle-text' },
  { value: 'medium', label: 'Medium', color: 'bg-brand-subtle-bg text-brand-subtle-text' },
  { value: 'low', label: 'Low', color: 'bg-success-subtle-bg text-success-subtle-text' },
];

export const VENDOR_STATUSES: { value: VendorStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'terminated', label: 'Terminated' },
];

export const ASSESSMENT_TYPES: { value: VendorAssessmentType; label: string }[] = [
  { value: 'initial', label: 'Initial Assessment' },
  { value: 'periodic', label: 'Periodic Review' },
  { value: 'incident_triggered', label: 'Incident Triggered' },
];

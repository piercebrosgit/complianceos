export interface CoverageCellPolicy {
  id: string;
  title: string;
  status: string;
}

export interface CoverageCell {
  covered: boolean;
  policies: CoverageCellPolicy[];
}

export interface CoverageFramework {
  id: string;
  label: string;
}

export interface CoverageMap {
  domains: string[];
  frameworks: CoverageFramework[];
  cells: Record<string, Record<string, CoverageCell>>;
}

export interface ComplianceGap {
  framework: string;
  requirement: string;
  description: string;
  domain: string;
}

export interface FrameworkScore {
  framework_id: string;
  framework_label: string;
  total_domains: number;
  covered_domains: number;
  percentage: number;
}

export interface ComplianceScore {
  overall_percentage: number;
  total_applicable: number;
  total_covered: number;
  frameworks: FrameworkScore[];
  control_level_percentage?: number;
}

// --- Phase 4: Control-Level Compliance Types ---

export type CoverageStatus = 'full' | 'partial' | 'none' | 'not_applicable' | 'compensating';
export type AssessmentType = 'automated' | 'manual' | 'hybrid';
export type ExtractType = 'full' | 'clauses' | 'requirements' | 'terms' | 'obligations';

export interface ComplianceMapping {
  id: string;
  org_id: string;
  policy_id: string | null;
  document_id: string | null;
  standard_id: string | null;
  regulation_id: string | null;
  control_id: string;
  control_title: string | null;
  coverage_status: CoverageStatus;
  evidence_notes: string | null;
  evidence_document_ids: string[];
  last_assessed_at: string | null;
  assessed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComplianceAssessment {
  id: string;
  org_id: string;
  framework: string;
  standard_id: string | null;
  assessment_type: AssessmentType;
  assessment_date: string;
  overall_score: number;
  total_controls: number;
  covered_controls: number;
  partial_controls: number;
  compensating_controls: number;
  not_applicable_controls: number;
  gap_count: number;
  control_scores: ControlScoreEntry[];
  assessor_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface ControlScoreEntry {
  control_id: string;
  control_title: string;
  coverage_status: CoverageStatus;
  policy_id: string | null;
  policy_title?: string;
}

export interface DocumentJsonExtract {
  id: string;
  document_id: string;
  org_id: string;
  extract_type: ExtractType;
  structured_data: DocumentExtractedData;
  model_used: string | null;
  extracted_at: string;
}

export interface DocumentExtractedData {
  obligations?: string[];
  requirements?: string[];
  controls_addressed?: string[];
  key_terms?: Record<string, string>;
  deadlines?: Array<{ description: string; date: string }>;
}

export interface ControlLevelFrameworkScore extends FrameworkScore {
  total_controls: number;
  full_controls: number;
  partial_controls: number;
  compensating_controls: number;
  not_applicable_controls: number;
  gap_controls: number;
  control_score: number;
  has_control_data: boolean;
}

export interface ControlLevelComplianceScore extends ComplianceScore {
  control_level_percentage: number;
}

export interface ControlMappingRow {
  control_id: string;
  control_title: string;
  policies: Record<string, CoverageStatus>;
}

export interface AutoMapSuggestion {
  control_id: string;
  control_title: string;
  policy_id: string;
  policy_title: string;
  coverage_status: CoverageStatus;
  confidence: number;
  reasoning: string;
}

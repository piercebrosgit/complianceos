-- Migration: Compliance Engine + Control-Level Scoring
-- Adds compliance_mappings, compliance_assessments, document_json_extracts tables

-- =============================================================================
-- 1. Compliance Mappings (org-scoped)
-- =============================================================================

CREATE TABLE compliance_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  policy_id uuid REFERENCES policies(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE CASCADE,
  standard_id uuid REFERENCES standards(id) ON DELETE SET NULL,
  regulation_id uuid REFERENCES regulations(id) ON DELETE SET NULL,
  control_id text NOT NULL,
  control_title text,
  coverage_status text NOT NULL DEFAULT 'none'
    CHECK (coverage_status IN ('full', 'partial', 'none', 'not_applicable', 'compensating')),
  evidence_notes text,
  evidence_document_ids uuid[] NOT NULL DEFAULT '{}',
  last_assessed_at timestamptz,
  assessed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(org_id, COALESCE(policy_id, '00000000-0000-0000-0000-000000000000'::uuid), COALESCE(document_id, '00000000-0000-0000-0000-000000000000'::uuid), control_id),
  CHECK (policy_id IS NOT NULL OR document_id IS NOT NULL)
);

CREATE INDEX idx_compliance_mappings_org_control ON compliance_mappings(org_id, control_id);
CREATE INDEX idx_compliance_mappings_standard_control ON compliance_mappings(standard_id, control_id);
CREATE INDEX idx_compliance_mappings_regulation_control ON compliance_mappings(regulation_id, control_id);
CREATE INDEX idx_compliance_mappings_policy ON compliance_mappings(policy_id);
CREATE INDEX idx_compliance_mappings_document ON compliance_mappings(document_id);
CREATE INDEX idx_compliance_mappings_coverage ON compliance_mappings(coverage_status);

-- =============================================================================
-- 2. Compliance Assessments (org-scoped, immutable snapshots)
-- =============================================================================

CREATE TABLE compliance_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  framework text NOT NULL,
  standard_id uuid REFERENCES standards(id) ON DELETE SET NULL,
  assessment_type text NOT NULL DEFAULT 'automated'
    CHECK (assessment_type IN ('automated', 'manual', 'hybrid')),
  assessment_date timestamptz NOT NULL DEFAULT now(),
  overall_score numeric NOT NULL DEFAULT 0,
  total_controls integer NOT NULL DEFAULT 0,
  covered_controls integer NOT NULL DEFAULT 0,
  partial_controls integer NOT NULL DEFAULT 0,
  compensating_controls integer NOT NULL DEFAULT 0,
  not_applicable_controls integer NOT NULL DEFAULT 0,
  gap_count integer NOT NULL DEFAULT 0,
  control_scores jsonb NOT NULL DEFAULT '[]',
  assessor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_compliance_assessments_org_framework ON compliance_assessments(org_id, framework, assessment_date DESC);

-- =============================================================================
-- 3. Document JSON Extracts (org-scoped)
-- =============================================================================

CREATE TABLE document_json_extracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  extract_type text NOT NULL DEFAULT 'full'
    CHECK (extract_type IN ('full', 'clauses', 'requirements', 'terms', 'obligations')),
  structured_data jsonb NOT NULL DEFAULT '{}',
  model_used text,
  extracted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_document_json_extracts_document ON document_json_extracts(document_id);

-- =============================================================================
-- 4. Extend notifications with compliance_mapping_id
-- =============================================================================

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS compliance_mapping_id uuid REFERENCES compliance_mappings(id) ON DELETE SET NULL;

-- =============================================================================
-- 5. RLS Policies
-- =============================================================================

ALTER TABLE compliance_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_json_extracts ENABLE ROW LEVEL SECURITY;

-- Compliance mappings: org-scoped
CREATE POLICY compliance_mappings_select ON compliance_mappings FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY compliance_mappings_insert ON compliance_mappings FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY compliance_mappings_update ON compliance_mappings FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY compliance_mappings_delete ON compliance_mappings FOR DELETE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));

-- Compliance assessments: org-scoped, read + insert only (immutable)
CREATE POLICY compliance_assessments_select ON compliance_assessments FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY compliance_assessments_insert ON compliance_assessments FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

-- Document JSON extracts: org-scoped, read + insert only
CREATE POLICY document_json_extracts_select ON document_json_extracts FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY document_json_extracts_insert ON document_json_extracts FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

-- =============================================================================
-- 6. Updated_at trigger for compliance_mappings
-- =============================================================================

CREATE TRIGGER compliance_mappings_updated_at BEFORE UPDATE ON compliance_mappings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Validation report snapshots
CREATE TABLE validation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organizations(id),
  name TEXT,
  checks_run TEXT[] NOT NULL,
  document_level JSONB NOT NULL DEFAULT '[]',
  per_section JSONB NOT NULL DEFAULT '[]',
  error_count INT NOT NULL DEFAULT 0,
  warning_count INT NOT NULL DEFAULT 0,
  passed_count INT NOT NULL DEFAULT 0,
  token_usage JSONB,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_validation_reports_doc ON validation_reports(document_id, created_at DESC);

-- RLS
ALTER TABLE validation_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own org reports"
  ON validation_reports FOR SELECT
  USING (org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own org reports"
  ON validation_reports FOR INSERT
  WITH CHECK (org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid()));

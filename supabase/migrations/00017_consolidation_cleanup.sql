-- =============================================================================
-- 00017: CONSOLIDATION CLEANUP
-- =============================================================================
-- This migration consolidates unapplied migrations (00011–00016), fixes FK
-- issues, drops unused tables, and resolves the compliance_assessments
-- name collision.
--
-- Safe to run multiple times (all statements are idempotent).
-- Run in the Supabase SQL Editor with service role.
-- =============================================================================


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 1: Apply missing document columns (from 00015)
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE documents ADD COLUMN IF NOT EXISTS doc_type TEXT DEFAULT 'policy';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS origin TEXT DEFAULT 'created';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;

-- Extend the status check constraint to include 'active'
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_status_check;
ALTER TABLE documents ADD CONSTRAINT documents_status_check
  CHECK (status IN ('draft', 'generating', 'review', 'complete', 'active'));

-- Backfill existing rows
UPDATE documents SET doc_type = 'policy' WHERE doc_type IS NULL;
UPDATE documents SET status = 'draft' WHERE status IS NULL;
UPDATE documents SET origin = 'created' WHERE origin IS NULL;
UPDATE documents SET version = 1 WHERE version IS NULL;

CREATE INDEX IF NOT EXISTS idx_documents_doc_type ON documents(doc_type);
CREATE INDEX IF NOT EXISTS idx_documents_origin ON documents(origin);


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 2: Apply GRC columns on documents (from 00011, idempotent)
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE documents ADD COLUMN IF NOT EXISTS policy_domain TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS batch_id UUID;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS batch_name TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS related_standards TEXT[] DEFAULT '{}';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS classification TEXT DEFAULT 'internal';

CREATE INDEX IF NOT EXISTS idx_documents_policy_domain ON documents(policy_domain);
CREATE INDEX IF NOT EXISTS idx_documents_batch_id ON documents(batch_id);


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 3: Onboarding columns on organizations (from 00012)
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE organizations ADD COLUMN IF NOT EXISTS onboarding_step INTEGER DEFAULT 1;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS onboarding_profile JSONB DEFAULT '{}';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 4: GRC tables (from 00011, idempotent)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS grc_model_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  model_id TEXT NOT NULL,
  temperature NUMERIC(3,2) DEFAULT 0.7,
  max_tokens INTEGER DEFAULT 8192,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS regulation_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id UUID NOT NULL,
  control_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  full_text TEXT,
  topics TEXT[] DEFAULT '{}',
  jurisdiction TEXT,
  effective_date DATE,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(regulation_id, control_id)
);

CREATE TABLE IF NOT EXISTS policy_regulation_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id UUID NOT NULL,
  requirement_id UUID NOT NULL REFERENCES regulation_requirements(id),
  mapping_method TEXT NOT NULL,
  relevance_score NUMERIC(3,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(policy_id, requirement_id)
);

CREATE TABLE IF NOT EXISTS compliance_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  regulation_id UUID,
  score NUMERIC(5,2) DEFAULT 0,
  total_requirements INTEGER DEFAULT 0,
  compliant_count INTEGER DEFAULT 0,
  partial_count INTEGER DEFAULT 0,
  non_compliant_count INTEGER DEFAULT 0,
  not_assessed_count INTEGER DEFAULT 0,
  snapshot_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, regulation_id, snapshot_date)
);

CREATE TABLE IF NOT EXISTS compliance_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS regulatory_feed_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  feed_type TEXT DEFAULT 'rss',
  regulatory_body TEXT,
  jurisdiction TEXT,
  topics TEXT[] DEFAULT '{}',
  fetch_interval_minutes INTEGER DEFAULT 60,
  is_active BOOLEAN DEFAULT true,
  last_fetched_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS regulatory_feed_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feed_source_id UUID NOT NULL REFERENCES regulatory_feed_sources(id),
  guid TEXT NOT NULL,
  title TEXT NOT NULL,
  link TEXT,
  published_at TIMESTAMPTZ,
  summary TEXT,
  classification TEXT DEFAULT 'unclassified',
  classification_confidence NUMERIC(3,2),
  is_regulatory_change BOOLEAN DEFAULT false,
  extracted_requirements JSONB,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(feed_source_id, guid)
);

CREATE TABLE IF NOT EXISTS control_assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  framework TEXT NOT NULL,
  control_ref TEXT NOT NULL,
  response JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_car_org_framework ON control_assessment_responses(org_id, framework);


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 5: Gap analysis & remediation (from 00013)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS gap_analysis_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  gap_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  framework TEXT NOT NULL,
  control_ref TEXT NOT NULL,
  requirement_title TEXT NOT NULL,
  description TEXT,
  source TEXT NOT NULL,
  suggested_policy_domain TEXT,
  suggested_action TEXT NOT NULL,
  existing_policy_id UUID,
  evidence_doc_ids UUID[] DEFAULT '{}',
  status TEXT DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','dismissed')),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_gar_org ON gap_analysis_results(org_id);
CREATE INDEX IF NOT EXISTS idx_gar_org_status ON gap_analysis_results(org_id, status);
CREATE INDEX IF NOT EXISTS idx_gar_org_framework ON gap_analysis_results(org_id, framework);

CREATE TABLE IF NOT EXISTS remediation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  action_type TEXT NOT NULL,
  target_policy_domain TEXT,
  target_policy_id UUID,
  gap_ids UUID[] DEFAULT '{}',
  effort_estimate TEXT DEFAULT 'medium',
  priority TEXT DEFAULT 'medium',
  frameworks_addressed TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','dismissed')),
  assigned_to UUID,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ri_org ON remediation_items(org_id);
CREATE INDEX IF NOT EXISTS idx_ri_org_status ON remediation_items(org_id, status);


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 6: Document analysis (from 00014)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS document_analysis_findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  finding_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  framework TEXT NOT NULL,
  control_ref TEXT,
  description TEXT NOT NULL,
  excerpt TEXT,
  recommendation TEXT,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_daf_org ON document_analysis_findings(org_id);
CREATE INDEX IF NOT EXISTS idx_daf_doc ON document_analysis_findings(document_id);

CREATE TABLE IF NOT EXISTS batch_analysis_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending',
  total_documents INTEGER DEFAULT 0,
  completed_documents INTEGER DEFAULT 0,
  total_findings INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_baj_org ON batch_analysis_jobs(org_id);


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 7: Fix compliance_assessments name collision
-- ─────────────────────────────────────────────────────────────────────────────
-- Two different schemas share the name "compliance_assessments":
--   A) 00007 (org-level snapshots): org_id, framework, standard_id, ...
--   B) 00011 (per-mapping checks): mapping_id, policy_id, requirement_id, ...
--
-- The code uses BOTH schemas. We need to determine which one is currently in
-- the DB and ensure both exist under distinct names.
--
-- Strategy:
--   - If the existing table has "mapping_id" → it's the 00011 version.
--     Rename it to mapping_compliance_assessments, then create the 00007 one.
--   - If the existing table has "assessment_type" → it's the 00007 version.
--     Keep it, and create mapping_compliance_assessments for the 00011 schema.
--   - If neither exists, create both.
-- ─────────────────────────────────────────────────────────────────────────────

-- Create the per-mapping assessments table (00011 schema) under a new name.
-- If it already exists, this is a no-op.
CREATE TABLE IF NOT EXISTS mapping_compliance_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mapping_id UUID NOT NULL REFERENCES policy_regulation_mappings(id),
  policy_id UUID NOT NULL,
  requirement_id UUID NOT NULL REFERENCES regulation_requirements(id),
  tier INTEGER NOT NULL CHECK (tier BETWEEN 1 AND 3),
  compliance_status TEXT NOT NULL,
  confidence NUMERIC(3,2),
  gaps JSONB DEFAULT '[]',
  recommendations JSONB DEFAULT '[]',
  reasoning TEXT,
  policy_version INTEGER DEFAULT 1,
  requirement_version INTEGER DEFAULT 1,
  prompt_used TEXT,
  raw_response TEXT,
  is_current BOOLEAN DEFAULT true,
  assessed_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- If the existing compliance_assessments table has the 00011 schema (mapping_id),
-- migrate its data to the new table and then drop + recreate as 00007 schema.
-- We use a DO block so we can check the schema dynamically.
DO $$
BEGIN
  -- Check if compliance_assessments exists and has mapping_id (00011 schema)
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'compliance_assessments' AND column_name = 'mapping_id'
  ) THEN
    -- Migrate data to the new table (skip duplicates)
    INSERT INTO mapping_compliance_assessments (
      id, mapping_id, policy_id, requirement_id, tier, compliance_status,
      confidence, gaps, recommendations, reasoning, policy_version,
      requirement_version, prompt_used, raw_response, is_current,
      assessed_at, created_at
    )
    SELECT id, mapping_id, policy_id, requirement_id, tier, compliance_status,
      confidence, gaps, recommendations, reasoning, policy_version,
      requirement_version, prompt_used, raw_response, is_current,
      assessed_at, created_at
    FROM compliance_assessments
    ON CONFLICT (id) DO NOTHING;

    -- Drop the old table
    DROP TABLE compliance_assessments CASCADE;
  END IF;

  -- Now create compliance_assessments with the 00007 (org-level) schema if missing
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'compliance_assessments'
  ) THEN
    CREATE TABLE compliance_assessments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      org_id UUID NOT NULL,
      framework TEXT NOT NULL,
      standard_id TEXT,
      assessment_type TEXT DEFAULT 'manual',
      assessment_date TIMESTAMPTZ DEFAULT now(),
      overall_score NUMERIC(5,2) DEFAULT 0,
      total_controls INTEGER DEFAULT 0,
      covered_controls INTEGER DEFAULT 0,
      partial_controls INTEGER DEFAULT 0,
      compensating_controls INTEGER DEFAULT 0,
      not_applicable_controls INTEGER DEFAULT 0,
      gap_count INTEGER DEFAULT 0,
      control_scores JSONB DEFAULT '[]',
      assessor_id UUID,
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE INDEX idx_ca_org ON compliance_assessments(org_id);
    CREATE INDEX idx_ca_org_framework ON compliance_assessments(org_id, framework);
  END IF;
END $$;


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 8: Fix policy_regulation_mappings FK (from 00016)
-- ─────────────────────────────────────────────────────────────────────────────

-- Drop the FK that points to grc_documents
ALTER TABLE policy_regulation_mappings
  DROP CONSTRAINT IF EXISTS policy_regulation_mappings_policy_id_fkey;

-- Clean up stale mappings that reference deleted documents
DELETE FROM policy_regulation_mappings
WHERE policy_id NOT IN (SELECT id FROM documents);

-- Add correct FK referencing the documents table
ALTER TABLE policy_regulation_mappings
  ADD CONSTRAINT policy_regulation_mappings_policy_id_fkey
  FOREIGN KEY (policy_id) REFERENCES documents(id) ON DELETE CASCADE;


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 9: Drop unused tables
-- ─────────────────────────────────────────────────────────────────────────────

-- grc_documents: legacy duplicate of documents, only needed for the old FK
-- (which we just fixed above). No code references remain after FK fix.
DROP TABLE IF EXISTS grc_documents CASCADE;

-- dashboard_widget_configs: created in 00001, never used by any code
DROP TABLE IF EXISTS dashboard_widget_configs CASCADE;

-- trusted_sources: created in 00001, never used by any code
DROP TABLE IF EXISTS trusted_sources CASCADE;


-- ─────────────────────────────────────────────────────────────────────────────
-- SECTION 10: Fix stale Gemini model references (from 00012)
-- ─────────────────────────────────────────────────────────────────────────────

UPDATE grc_model_configs
  SET model_id = REPLACE(model_id, 'gemini-2.0-flash-lite', 'gemini-2.5-flash-lite'),
      updated_at = now()
  WHERE model_id LIKE '%gemini-2.0-flash-lite%';

UPDATE grc_model_configs
  SET model_id = REPLACE(model_id, 'gemini-2.0-flash', 'gemini-2.5-flash'),
      updated_at = now()
  WHERE model_id LIKE '%gemini-2.0-flash%';


-- ─────────────────────────────────────────────────────────────────────────────
-- DONE
-- ─────────────────────────────────────────────────────────────────────────────
-- After running this migration:
-- 1. Update code: rename compliance_assessments → mapping_compliance_assessments
--    in compliance-engine.ts, score-calculator.ts, and reset/route.ts
-- 2. Remove syncToGrcDocuments() from policy-mapper.ts (grc_documents is gone)
-- 3. Remove debug/fix-mapping-fk route (no longer needed)
-- 4. Regenerate database.types.ts: npx supabase gen types typescript --local
-- =============================================================================

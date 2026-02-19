-- Migration: Document Management System Overhaul
-- Adds document folders, categories (array), sensitivity, versioning columns, reference IDs

-- =============================================================================
-- 1. Document Folders
-- =============================================================================

CREATE TABLE document_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  parent_id uuid REFERENCES document_folders(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'general',
  color text,
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(org_id, parent_id, name)
);

CREATE INDEX idx_document_folders_org ON document_folders(org_id);
CREATE INDEX idx_document_folders_parent ON document_folders(parent_id);

-- =============================================================================
-- 2. Extend documents table
-- =============================================================================

ALTER TABLE documents
  ADD COLUMN categories text[] NOT NULL DEFAULT '{general}',
  ADD COLUMN sub_category text,
  ADD COLUMN folder_id uuid REFERENCES document_folders(id) ON DELETE SET NULL,
  ADD COLUMN sensitivity text DEFAULT 'internal'
    CHECK (sensitivity IN ('public', 'internal', 'confidential', 'restricted')),
  ADD COLUMN retention_date date,
  ADD COLUMN reference_id text;

-- GIN index for array column
CREATE INDEX idx_documents_categories ON documents USING GIN (categories);
CREATE INDEX idx_documents_folder ON documents(folder_id);
CREATE INDEX idx_documents_sensitivity ON documents(sensitivity);
CREATE INDEX idx_documents_reference_id ON documents(reference_id);

-- =============================================================================
-- 3. Document versioning columns (on existing document_versions table)
-- =============================================================================

-- Add publishing workflow columns if document_versions table exists
ALTER TABLE document_versions
  ADD COLUMN IF NOT EXISTS published_at timestamptz,
  ADD COLUMN IF NOT EXISTS published_by uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS change_summary text;

-- =============================================================================
-- 4. RLS Policies
-- =============================================================================

ALTER TABLE document_folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY document_folders_select ON document_folders FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

CREATE POLICY document_folders_insert ON document_folders FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

CREATE POLICY document_folders_update ON document_folders FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

CREATE POLICY document_folders_delete ON document_folders FOR DELETE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));

-- =============================================================================
-- 5. Updated_at trigger for document_folders
-- =============================================================================

CREATE TRIGGER document_folders_updated_at BEFORE UPDATE ON document_folders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

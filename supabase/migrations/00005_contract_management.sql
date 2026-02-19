-- Migration: Contract Management System
-- Adds contracts, contract_clauses, contract_comparisons tables

-- =============================================================================
-- 1. Extend notifications for contract references
-- =============================================================================

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS contract_id uuid;

-- =============================================================================
-- 2. Contracts
-- =============================================================================

CREATE TABLE contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  contract_type text NOT NULL DEFAULT 'other'
    CHECK (contract_type IN ('client', 'third_party', 'employee', 'contractor', 'nda', 'sla', 'dpa', 'other')),
  title text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'negotiation', 'pending_signature', 'active', 'expired', 'terminated', 'renewed')),
  parties jsonb NOT NULL DEFAULT '[]',
  effective_date date,
  expiration_date date,
  auto_renew boolean NOT NULL DEFAULT false,
  renewal_notice_days integer,
  renewal_terms text,
  value_amount numeric,
  value_currency text DEFAULT 'USD',
  key_terms jsonb NOT NULL DEFAULT '{}',
  owner_id uuid NOT NULL REFERENCES profiles(id),
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contracts_org ON contracts(org_id);
CREATE INDEX idx_contracts_status ON contracts(org_id, status);
CREATE INDEX idx_contracts_type ON contracts(org_id, contract_type);
CREATE INDEX idx_contracts_owner ON contracts(owner_id);
CREATE INDEX idx_contracts_document ON contracts(document_id);
CREATE INDEX idx_contracts_expiration ON contracts(expiration_date)
  WHERE status IN ('active', 'renewed');
CREATE INDEX idx_contracts_department ON contracts(department_id);

-- =============================================================================
-- 3. Contract Clauses
-- =============================================================================

CREATE TABLE contract_clauses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  section_id uuid REFERENCES document_sections(id) ON DELETE SET NULL,
  clause_type text NOT NULL,
  original_text text NOT NULL,
  proposed_text text,
  status text NOT NULL DEFAULT 'original'
    CHECK (status IN ('original', 'proposed', 'accepted', 'rejected', 'counter_proposed')),
  proposed_by uuid REFERENCES profiles(id),
  reviewed_by uuid REFERENCES profiles(id),
  risk_level text NOT NULL DEFAULT 'none'
    CHECK (risk_level IN ('critical', 'high', 'medium', 'low', 'none')),
  ai_analysis jsonb NOT NULL DEFAULT '{}',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contract_clauses_contract ON contract_clauses(contract_id);
CREATE INDEX idx_contract_clauses_type ON contract_clauses(clause_type);
CREATE INDEX idx_contract_clauses_status ON contract_clauses(status);
CREATE INDEX idx_contract_clauses_risk ON contract_clauses(risk_level)
  WHERE risk_level IN ('critical', 'high');

-- =============================================================================
-- 4. Contract Comparisons
-- =============================================================================

CREATE TABLE contract_comparisons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  compared_against_type text NOT NULL
    CHECK (compared_against_type IN ('regulation', 'standard', 'policy', 'template')),
  compared_against_id uuid,
  findings jsonb NOT NULL DEFAULT '[]',
  risk_score numeric,
  non_compliant_clauses jsonb NOT NULL DEFAULT '[]',
  recommendations jsonb NOT NULL DEFAULT '[]',
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contract_comparisons_contract ON contract_comparisons(contract_id);
CREATE INDEX idx_contract_comparisons_org ON contract_comparisons(org_id);

-- =============================================================================
-- 5. FK constraint for notifications.contract_id
-- =============================================================================

ALTER TABLE notifications
  ADD CONSTRAINT notifications_contract_id_fkey
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE SET NULL;

-- =============================================================================
-- 6. RLS Policies
-- =============================================================================

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_clauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_comparisons ENABLE ROW LEVEL SECURITY;

-- Contracts: org-scoped
CREATE POLICY contracts_select ON contracts FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY contracts_insert ON contracts FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY contracts_update ON contracts FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY contracts_delete ON contracts FOR DELETE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));

-- Contract clauses: accessible via contract org
CREATE POLICY contract_clauses_select ON contract_clauses FOR SELECT
  USING (contract_id IN (SELECT c.id FROM contracts c JOIN org_members om ON om.org_id = c.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY contract_clauses_insert ON contract_clauses FOR INSERT
  WITH CHECK (contract_id IN (SELECT c.id FROM contracts c JOIN org_members om ON om.org_id = c.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY contract_clauses_update ON contract_clauses FOR UPDATE
  USING (contract_id IN (SELECT c.id FROM contracts c JOIN org_members om ON om.org_id = c.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY contract_clauses_delete ON contract_clauses FOR DELETE
  USING (contract_id IN (SELECT c.id FROM contracts c JOIN org_members om ON om.org_id = c.org_id WHERE om.user_id = auth.uid()));

-- Contract comparisons: org-scoped
CREATE POLICY contract_comparisons_select ON contract_comparisons FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY contract_comparisons_insert ON contract_comparisons FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

-- =============================================================================
-- 7. Updated_at triggers
-- =============================================================================

CREATE TRIGGER contracts_updated_at BEFORE UPDATE ON contracts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER contract_clauses_updated_at BEFORE UPDATE ON contract_clauses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

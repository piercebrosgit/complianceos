-- Phase 5: Security Questionnaires & GRC Process Tracking
-- Tables: questionnaires, questionnaire_items, grc_processes, grc_process_runs

-- ============================================================
-- questionnaires
-- ============================================================
CREATE TABLE IF NOT EXISTS questionnaires (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('csv', 'xlsx', 'manual')) DEFAULT 'manual',
  sender_name text,
  due_date date,
  status text NOT NULL CHECK (status IN ('imported', 'in_progress', 'ai_review', 'human_review', 'submitted')) DEFAULT 'imported',
  total_items int NOT NULL DEFAULT 0,
  answered_items int NOT NULL DEFAULT 0,
  ai_answered_items int NOT NULL DEFAULT 0,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_questionnaires_org_status ON questionnaires(org_id, status);

-- ============================================================
-- questionnaire_items
-- ============================================================
CREATE TABLE IF NOT EXISTS questionnaire_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id uuid NOT NULL REFERENCES questionnaires(id) ON DELETE CASCADE,
  order_index int NOT NULL,
  category text,
  question text NOT NULL,
  answer text,
  ai_suggested_answer text,
  confidence numeric(3,2) CHECK (confidence >= 0 AND confidence <= 1),
  source_references jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL CHECK (status IN ('unanswered', 'ai_draft', 'human_edited', 'approved', 'flagged')) DEFAULT 'unanswered',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_questionnaire_items_qid_order ON questionnaire_items(questionnaire_id, order_index);

-- ============================================================
-- grc_processes
-- ============================================================
CREATE TABLE IF NOT EXISTS grc_processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual')),
  category text,
  checklist_template jsonb NOT NULL DEFAULT '[]',
  owner_id uuid REFERENCES auth.users(id),
  is_template boolean NOT NULL DEFAULT false,
  next_due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_grc_processes_org_freq ON grc_processes(org_id, frequency);

-- ============================================================
-- grc_process_runs
-- ============================================================
CREATE TABLE IF NOT EXISTS grc_process_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id uuid NOT NULL REFERENCES grc_processes(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  period_label text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'overdue', 'skipped')) DEFAULT 'pending',
  checklist_state jsonb NOT NULL DEFAULT '[]',
  started_at timestamptz,
  completed_at timestamptz,
  completed_by uuid REFERENCES auth.users(id),
  due_at timestamptz NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_grc_process_runs_pid_due ON grc_process_runs(process_id, due_at DESC);
CREATE INDEX idx_grc_process_runs_org_status_due ON grc_process_runs(org_id, status, due_at);

-- ============================================================
-- RLS Policies
-- ============================================================
ALTER TABLE questionnaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE questionnaire_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE grc_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE grc_process_runs ENABLE ROW LEVEL SECURITY;

-- questionnaires: org-scoped SELECT/INSERT/UPDATE
CREATE POLICY questionnaires_select ON questionnaires FOR SELECT USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY questionnaires_insert ON questionnaires FOR INSERT WITH CHECK (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY questionnaires_update ON questionnaires FOR UPDATE USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY questionnaires_delete ON questionnaires FOR DELETE USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
);

-- questionnaire_items: access via questionnaire org scope
CREATE POLICY questionnaire_items_select ON questionnaire_items FOR SELECT USING (
  questionnaire_id IN (
    SELECT id FROM questionnaires WHERE org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  )
);
CREATE POLICY questionnaire_items_insert ON questionnaire_items FOR INSERT WITH CHECK (
  questionnaire_id IN (
    SELECT id FROM questionnaires WHERE org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  )
);
CREATE POLICY questionnaire_items_update ON questionnaire_items FOR UPDATE USING (
  questionnaire_id IN (
    SELECT id FROM questionnaires WHERE org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  )
);

-- grc_processes: org-scoped
CREATE POLICY grc_processes_select ON grc_processes FOR SELECT USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY grc_processes_insert ON grc_processes FOR INSERT WITH CHECK (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY grc_processes_update ON grc_processes FOR UPDATE USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY grc_processes_delete ON grc_processes FOR DELETE USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
);

-- grc_process_runs: org-scoped
CREATE POLICY grc_process_runs_select ON grc_process_runs FOR SELECT USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY grc_process_runs_insert ON grc_process_runs FOR INSERT WITH CHECK (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);
CREATE POLICY grc_process_runs_update ON grc_process_runs FOR UPDATE USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);

-- ============================================================
-- Triggers: update_updated_at
-- ============================================================
CREATE TRIGGER update_questionnaires_updated_at
  BEFORE UPDATE ON questionnaires
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_questionnaire_items_updated_at
  BEFORE UPDATE ON questionnaire_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_grc_processes_updated_at
  BEFORE UPDATE ON grc_processes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_grc_process_runs_updated_at
  BEFORE UPDATE ON grc_process_runs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

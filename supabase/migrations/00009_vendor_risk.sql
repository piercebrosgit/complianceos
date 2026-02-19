-- Phase 6: Vendor Assessment + Risk Register
-- Adds vendors, vendor_assessments, risk_register, risk_snapshots

-- ============================================================
-- vendors
-- ============================================================
CREATE TABLE public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  website_url text,
  category text NOT NULL DEFAULT 'technology'
    CHECK (category IN ('technology','cloud_infrastructure','saas','security','professional_services','financial','legal','hr','facilities','marketing','data_processing','other')),
  criticality text NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('critical','high','medium','low')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','under_review','approved','suspended','terminated')),
  primary_contact jsonb DEFAULT '{}',
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  description text,
  tags text[] DEFAULT '{}',
  last_assessed_at timestamptz,
  next_assessment_due timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_vendors_org_status ON public.vendors(org_id, status);
CREATE INDEX idx_vendors_org_criticality ON public.vendors(org_id, criticality);
CREATE INDEX idx_vendors_next_assessment ON public.vendors(next_assessment_due) WHERE status IN ('active','approved');

CREATE TRIGGER vendors_updated_at
  BEFORE UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY vendors_select ON public.vendors FOR SELECT
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY vendors_insert ON public.vendors FOR INSERT
  WITH CHECK (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY vendors_update ON public.vendors FOR UPDATE
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY vendors_delete ON public.vendors FOR DELETE
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid() AND role IN ('owner','admin')));

-- ============================================================
-- vendor_assessments
-- ============================================================
CREATE TABLE public.vendor_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  assessment_type text NOT NULL DEFAULT 'initial'
    CHECK (assessment_type IN ('initial','periodic','incident_triggered')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','in_progress','completed','cancelled')),
  risk_score numeric CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_level text CHECK (risk_level IN ('critical','high','medium','low','none')),
  findings jsonb DEFAULT '[]',
  website_scan_results jsonb,
  security_materials jsonb DEFAULT '[]',
  report_document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  assessed_by uuid REFERENCES auth.users(id),
  completed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_vendor_assessments_vendor ON public.vendor_assessments(vendor_id);
CREATE INDEX idx_vendor_assessments_org_status ON public.vendor_assessments(org_id, status);
CREATE INDEX idx_vendor_assessments_risk ON public.vendor_assessments(risk_level) WHERE risk_level IN ('critical','high');

CREATE TRIGGER vendor_assessments_updated_at
  BEFORE UPDATE ON public.vendor_assessments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE public.vendor_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY vendor_assessments_select ON public.vendor_assessments FOR SELECT
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY vendor_assessments_insert ON public.vendor_assessments FOR INSERT
  WITH CHECK (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY vendor_assessments_update ON public.vendor_assessments FOR UPDATE
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

-- ============================================================
-- risk_register
-- ============================================================
CREATE TABLE public.risk_register (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'operational'
    CHECK (category IN ('operational','compliance','security','financial','strategic','vendor','legal')),
  source_type text CHECK (source_type IN ('vendor_assessment','compliance_gap','change_event','contract_non_compliance','manual')),
  source_id uuid,
  likelihood int NOT NULL DEFAULT 3 CHECK (likelihood >= 1 AND likelihood <= 5),
  impact int NOT NULL DEFAULT 3 CHECK (impact >= 1 AND impact <= 5),
  risk_score int GENERATED ALWAYS AS (likelihood * impact) STORED,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','mitigating','accepted','transferred','closed')),
  mitigation_plan text,
  mitigation_status text NOT NULL DEFAULT 'not_started'
    CHECK (mitigation_status IN ('not_started','in_progress','completed','not_applicable')),
  owner_id uuid REFERENCES auth.users(id),
  due_date date,
  review_date date,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_risk_register_org_status ON public.risk_register(org_id, status);
CREATE INDEX idx_risk_register_score ON public.risk_register(risk_score DESC) WHERE status = 'open';
CREATE INDEX idx_risk_register_owner ON public.risk_register(owner_id, due_date);
CREATE INDEX idx_risk_register_source ON public.risk_register(source_type, source_id);

CREATE TRIGGER risk_register_updated_at
  BEFORE UPDATE ON public.risk_register
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE public.risk_register ENABLE ROW LEVEL SECURITY;

CREATE POLICY risk_register_select ON public.risk_register FOR SELECT
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY risk_register_insert ON public.risk_register FOR INSERT
  WITH CHECK (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY risk_register_update ON public.risk_register FOR UPDATE
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY risk_register_delete ON public.risk_register FOR DELETE
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid() AND role IN ('owner','admin')));

-- ============================================================
-- risk_snapshots
-- ============================================================
CREATE TABLE public.risk_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  snapshot_date date NOT NULL,
  total_risks int DEFAULT 0,
  open_risks int DEFAULT 0,
  critical_risks int DEFAULT 0,
  high_risks int DEFAULT 0,
  medium_risks int DEFAULT 0,
  low_risks int DEFAULT 0,
  avg_risk_score numeric DEFAULT 0,
  by_category jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, snapshot_date)
);

CREATE INDEX idx_risk_snapshots_org_date ON public.risk_snapshots(org_id, snapshot_date DESC);

ALTER TABLE public.risk_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY risk_snapshots_select ON public.risk_snapshots FOR SELECT
  USING (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

CREATE POLICY risk_snapshots_insert ON public.risk_snapshots FOR INSERT
  WITH CHECK (org_id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid()));

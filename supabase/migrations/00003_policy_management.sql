-- Migration: Policy Management System
-- Adds departments, policies, policy_documents, change detection, reviews, audit trail

-- =============================================================================
-- 1. Extend existing tables
-- =============================================================================

-- Extend organizations with industry/jurisdiction fields
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS industry text,
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS employee_count text;

-- Extend notifications with new FK columns and email tracking
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS policy_id uuid,
  ADD COLUMN IF NOT EXISTS change_event_id uuid,
  ADD COLUMN IF NOT EXISTS review_id uuid,
  ADD COLUMN IF NOT EXISTS email_sent boolean NOT NULL DEFAULT false;

-- =============================================================================
-- 2. Departments
-- =============================================================================

CREATE TABLE departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  policy_domains text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(org_id, name)
);

-- Add department_id to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user';

-- =============================================================================
-- 3. Policies
-- =============================================================================

CREATE TABLE policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  domain text NOT NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'approved', 'published', 'needs_update', 'retired')),
  version integer NOT NULL DEFAULT 1,
  owner_id uuid NOT NULL REFERENCES profiles(id),
  reviewer_id uuid REFERENCES profiles(id),
  compliance_frameworks text[] NOT NULL DEFAULT '{}',
  policy_profile jsonb NOT NULL DEFAULT '{}',
  review_cycle_days integer NOT NULL DEFAULT 365,
  last_reviewed_at timestamptz,
  next_review_at timestamptz,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_policies_org ON policies(org_id);
CREATE INDEX idx_policies_department ON policies(department_id);
CREATE INDEX idx_policies_status ON policies(org_id, status);
CREATE INDEX idx_policies_domain ON policies(org_id, domain);
CREATE INDEX idx_policies_owner ON policies(owner_id);
CREATE INDEX idx_policies_next_review ON policies(next_review_at) WHERE status IN ('published', 'needs_update');

-- =============================================================================
-- 4. Policy Documents (join table)
-- =============================================================================

CREATE TABLE policy_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  document_role text NOT NULL DEFAULT 'policy-statement',
  order_index integer NOT NULL DEFAULT 0,
  is_required boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(policy_id, document_id)
);

CREATE INDEX idx_policy_documents_policy ON policy_documents(policy_id);
CREATE INDEX idx_policy_documents_document ON policy_documents(document_id);

-- =============================================================================
-- 5. Change Detection
-- =============================================================================

CREATE TABLE change_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  source_type text NOT NULL
    CHECK (source_type IN ('regulatory_feed', 'news_api', 'legal_database', 'internal', 'manual')),
  config jsonb NOT NULL DEFAULT '{}',
  domains text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  last_scanned_at timestamptz,
  scan_frequency text NOT NULL DEFAULT 'daily'
    CHECK (scan_frequency IN ('hourly', 'daily', 'weekly', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_change_sources_org ON change_sources(org_id);

CREATE TABLE change_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id uuid REFERENCES change_sources(id) ON DELETE SET NULL,
  event_type text NOT NULL
    CHECK (event_type IN ('regulatory_update', 'legal_change', 'industry_standard', 'internal_change', 'vendor_change', 'org_restructure')),
  title text NOT NULL,
  summary text,
  details text,
  source_url text,
  affected_domains text[] NOT NULL DEFAULT '{}',
  severity text NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('critical', 'high', 'medium', 'low', 'informational')),
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'acknowledged', 'in_progress', 'resolved', 'dismissed')),
  detected_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_by uuid REFERENCES profiles(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_change_events_org ON change_events(org_id);
CREATE INDEX idx_change_events_status ON change_events(org_id, status);
CREATE INDEX idx_change_events_severity ON change_events(org_id, severity);
CREATE INDEX idx_change_events_detected ON change_events(detected_at DESC);

CREATE TABLE change_impacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  change_event_id uuid NOT NULL REFERENCES change_events(id) ON DELETE CASCADE,
  policy_id uuid NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  impact_summary text,
  affected_sections text[] NOT NULL DEFAULT '{}',
  action_taken text NOT NULL DEFAULT 'none'
    CHECK (action_taken IN ('none', 'auto_updated', 'manual_update', 'dismissed', 'review_requested')),
  action_by uuid REFERENCES profiles(id),
  action_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_change_impacts_event ON change_impacts(change_event_id);
CREATE INDEX idx_change_impacts_policy ON change_impacts(policy_id);

-- =============================================================================
-- 6. Review & Approval
-- =============================================================================

CREATE TABLE policy_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  initiated_by uuid NOT NULL REFERENCES profiles(id),
  reviewer_id uuid NOT NULL REFERENCES profiles(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'approved', 'changes_requested', 'rejected')),
  review_type text NOT NULL DEFAULT 'manual'
    CHECK (review_type IN ('initial', 'periodic', 'change_triggered', 'manual')),
  trigger_event_id uuid REFERENCES change_events(id) ON DELETE SET NULL,
  summary text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_policy_reviews_policy ON policy_reviews(policy_id);
CREATE INDEX idx_policy_reviews_reviewer ON policy_reviews(reviewer_id);
CREATE INDEX idx_policy_reviews_status ON policy_reviews(status);

CREATE TABLE review_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES policy_reviews(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  section_id uuid REFERENCES document_sections(id) ON DELETE SET NULL,
  author_id uuid NOT NULL REFERENCES profiles(id),
  content text NOT NULL,
  is_resolved boolean NOT NULL DEFAULT false,
  resolved_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_review_comments_review ON review_comments(review_id);

-- =============================================================================
-- 7. Notification Preferences
-- =============================================================================

CREATE TABLE notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  notification_type text NOT NULL,
  in_app boolean NOT NULL DEFAULT true,
  email boolean NOT NULL DEFAULT true,
  email_frequency text NOT NULL DEFAULT 'immediate'
    CHECK (email_frequency IN ('immediate', 'daily_digest', 'weekly_digest')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, notification_type)
);

CREATE INDEX idx_notification_prefs_user ON notification_preferences(user_id);

-- =============================================================================
-- 8. Audit Log
-- =============================================================================

CREATE TABLE audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_log_org ON audit_log(org_id);
CREATE INDEX idx_audit_log_resource ON audit_log(resource_type, resource_id);
CREATE INDEX idx_audit_log_user ON audit_log(user_id);
CREATE INDEX idx_audit_log_created ON audit_log(created_at DESC);

-- =============================================================================
-- 9. Add FK constraints to notifications for new columns
-- =============================================================================

ALTER TABLE notifications
  ADD CONSTRAINT notifications_policy_id_fkey
    FOREIGN KEY (policy_id) REFERENCES policies(id) ON DELETE SET NULL,
  ADD CONSTRAINT notifications_change_event_id_fkey
    FOREIGN KEY (change_event_id) REFERENCES change_events(id) ON DELETE SET NULL,
  ADD CONSTRAINT notifications_review_id_fkey
    FOREIGN KEY (review_id) REFERENCES policy_reviews(id) ON DELETE SET NULL;

-- =============================================================================
-- 10. RLS Policies
-- =============================================================================

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_impacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Helper: get the user's org IDs
-- (reuses existing function if present, otherwise org_members-based)
-- Departments: org-scoped
CREATE POLICY departments_select ON departments FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY departments_insert ON departments FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));
CREATE POLICY departments_update ON departments FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));
CREATE POLICY departments_delete ON departments FOR DELETE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));

-- Policies: org-scoped
CREATE POLICY policies_select ON policies FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY policies_insert ON policies FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY policies_update ON policies FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY policies_delete ON policies FOR DELETE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));

-- Policy documents: accessible if user can access the policy
CREATE POLICY policy_documents_select ON policy_documents FOR SELECT
  USING (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY policy_documents_insert ON policy_documents FOR INSERT
  WITH CHECK (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY policy_documents_update ON policy_documents FOR UPDATE
  USING (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY policy_documents_delete ON policy_documents FOR DELETE
  USING (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));

-- Change sources: org-scoped, admin only for write
CREATE POLICY change_sources_select ON change_sources FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY change_sources_insert ON change_sources FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));
CREATE POLICY change_sources_update ON change_sources FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));
CREATE POLICY change_sources_delete ON change_sources FOR DELETE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid() AND om.role IN ('owner', 'admin')));

-- Change events: org-scoped
CREATE POLICY change_events_select ON change_events FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY change_events_insert ON change_events FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY change_events_update ON change_events FOR UPDATE
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

-- Change impacts: accessible via change event org
CREATE POLICY change_impacts_select ON change_impacts FOR SELECT
  USING (change_event_id IN (SELECT ce.id FROM change_events ce JOIN org_members om ON om.org_id = ce.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY change_impacts_insert ON change_impacts FOR INSERT
  WITH CHECK (change_event_id IN (SELECT ce.id FROM change_events ce JOIN org_members om ON om.org_id = ce.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY change_impacts_update ON change_impacts FOR UPDATE
  USING (change_event_id IN (SELECT ce.id FROM change_events ce JOIN org_members om ON om.org_id = ce.org_id WHERE om.user_id = auth.uid()));

-- Policy reviews: accessible via policy org
CREATE POLICY policy_reviews_select ON policy_reviews FOR SELECT
  USING (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY policy_reviews_insert ON policy_reviews FOR INSERT
  WITH CHECK (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY policy_reviews_update ON policy_reviews FOR UPDATE
  USING (policy_id IN (SELECT p.id FROM policies p JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));

-- Review comments: accessible via review's policy org
CREATE POLICY review_comments_select ON review_comments FOR SELECT
  USING (review_id IN (SELECT pr.id FROM policy_reviews pr JOIN policies p ON p.id = pr.policy_id JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY review_comments_insert ON review_comments FOR INSERT
  WITH CHECK (review_id IN (SELECT pr.id FROM policy_reviews pr JOIN policies p ON p.id = pr.policy_id JOIN org_members om ON om.org_id = p.org_id WHERE om.user_id = auth.uid()));
CREATE POLICY review_comments_update ON review_comments FOR UPDATE
  USING (author_id = auth.uid() OR resolved_by = auth.uid());

-- Notification preferences: user-scoped
CREATE POLICY notification_prefs_select ON notification_preferences FOR SELECT
  USING (user_id = auth.uid());
CREATE POLICY notification_prefs_insert ON notification_preferences FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY notification_prefs_update ON notification_preferences FOR UPDATE
  USING (user_id = auth.uid());
CREATE POLICY notification_prefs_delete ON notification_preferences FOR DELETE
  USING (user_id = auth.uid());

-- Audit log: org-scoped, read-only for non-service roles
CREATE POLICY audit_log_select ON audit_log FOR SELECT
  USING (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));
CREATE POLICY audit_log_insert ON audit_log FOR INSERT
  WITH CHECK (org_id IN (SELECT om.org_id FROM org_members om WHERE om.user_id = auth.uid()));

-- =============================================================================
-- 11. Updated_at triggers
-- =============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER departments_updated_at BEFORE UPDATE ON departments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER policies_updated_at BEFORE UPDATE ON policies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

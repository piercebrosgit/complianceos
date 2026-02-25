-- 00018_training_module.sql
-- LMS-lite training module: courses, modules, quizzes, assignments, progress, schedules

-- ─── Training Courses ───
CREATE TABLE IF NOT EXISTS training_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  policy_domain TEXT,
  content_type TEXT DEFAULT 'generated' CHECK (content_type IN ('generated', 'uploaded')),
  duration_minutes INTEGER DEFAULT 30,
  passing_score INTEGER DEFAULT 80,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_training_courses_org ON training_courses(org_id);

-- ─── Training Modules (lessons within a course) ───
CREATE TABLE IF NOT EXISTS training_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES training_courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content_html TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_training_modules_course ON training_modules(course_id);

-- ─── Quizzes (one per module) ───
CREATE TABLE IF NOT EXISTS training_quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES training_modules(id) ON DELETE CASCADE,
  questions JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_training_quizzes_module ON training_quizzes(module_id);

-- ─── Assignments (email-based, no user account needed) ───
CREATE TABLE IF NOT EXISTS training_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES training_courses(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  access_token TEXT NOT NULL,
  assigned_at TIMESTAMPTZ DEFAULT now(),
  due_date DATE,
  status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'overdue')),
  completed_at TIMESTAMPTZ,
  score INTEGER,
  certificate_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_training_assignments_org ON training_assignments(org_id);
CREATE INDEX IF NOT EXISTS idx_training_assignments_token ON training_assignments(access_token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_training_assignments_email_course ON training_assignments(org_id, course_id, email);

-- ─── Progress (per-module progress within an assignment) ───
CREATE TABLE IF NOT EXISTS training_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES training_assignments(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES training_modules(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  quiz_score INTEGER,
  quiz_answers JSONB
);

CREATE INDEX IF NOT EXISTS idx_training_progress_assignment ON training_progress(assignment_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_training_progress_unique ON training_progress(assignment_id, module_id);

-- ─── Schedules (recurring assignment rules) ───
CREATE TABLE IF NOT EXISTS training_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES training_courses(id) ON DELETE CASCADE,
  frequency TEXT DEFAULT 'annual' CHECK (frequency IN ('annual', 'quarterly', 'one_time')),
  next_run DATE,
  target_group TEXT DEFAULT 'all' CHECK (target_group IN ('all', 'department', 'role')),
  target_filter JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_training_schedules_org ON training_schedules(org_id);

-- ─── RLS Policies ───
ALTER TABLE training_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_schedules ENABLE ROW LEVEL SECURITY;

-- Service role gets full access (app backend)
CREATE POLICY training_courses_service ON training_courses FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY training_modules_service ON training_modules FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY training_quizzes_service ON training_quizzes FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY training_assignments_service ON training_assignments FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY training_progress_service ON training_progress FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY training_schedules_service ON training_schedules FOR ALL TO service_role USING (true) WITH CHECK (true);

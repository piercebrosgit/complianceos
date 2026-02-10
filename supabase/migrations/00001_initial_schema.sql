-- Documentor: Complete Database Schema
-- All tables with RLS enabled

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================
-- 1. Organizations
-- ============================================
create table organizations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  tier text not null default 'free' check (tier in ('free', 'pro', 'enterprise')),
  daily_token_limit integer not null default 100000,
  settings jsonb default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table organizations enable row level security;

-- ============================================
-- 2. Profiles
-- ============================================
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table profiles enable row level security;

-- ============================================
-- 3. Org Members
-- ============================================
create table org_members (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'viewer' check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  unique(org_id, user_id)
);

alter table org_members enable row level security;

-- ============================================
-- 4. User Settings
-- ============================================
create table user_settings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  gemini_api_key_encrypted text,
  tavily_api_key_encrypted text,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  density text not null default 'comfortable' check (density in ('comfortable', 'compact')),
  preferences jsonb default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, org_id)
);

alter table user_settings enable row level security;

-- ============================================
-- 5. Projects
-- ============================================
create table projects (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  name text not null,
  description text,
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table projects enable row level security;

-- ============================================
-- 6. Documents
-- ============================================
create table documents (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  project_id uuid references projects on delete set null,
  title text not null,
  doc_type text not null,
  description text,
  global_prompt text,
  template_id uuid,
  created_by uuid not null references auth.users,
  status text not null default 'draft' check (status in ('draft', 'generating', 'review', 'complete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table documents enable row level security;

-- ============================================
-- 7. Document Sections
-- ============================================
create table document_sections (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references documents on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  parent_section_id uuid references document_sections on delete set null,
  chapter_id uuid references document_sections on delete set null,
  title text not null,
  depth integer not null default 0,
  order_index integer not null default 0,
  contract jsonb,
  skeleton jsonb,
  active_version_id uuid,
  pending_version_id uuid,
  runtime_status text not null default 'planned' check (runtime_status in ('planned', 'queued', 'running', 'drafted', 'validated', 'failed')),
  dependency_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table document_sections enable row level security;

-- ============================================
-- 8. Section Versions
-- ============================================
create table section_versions (
  id uuid primary key default uuid_generate_v4(),
  section_id uuid not null references document_sections on delete cascade,
  document_id uuid not null references documents on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  content text,
  content_html text,
  edit_source text not null default 'ai' check (edit_source in ('ai', 'manual', 'import')),
  job_step_id uuid,
  cited_source_chunk_ids uuid[] default '{}',
  cited_tokens text[] default '{}',
  context_used jsonb,
  superseded boolean not null default false,
  version_number integer not null default 1,
  created_at timestamptz not null default now()
);

alter table section_versions enable row level security;

-- Add FK for active/pending version (after section_versions exists)
alter table document_sections
  add constraint fk_active_version foreign key (active_version_id) references section_versions(id) on delete set null,
  add constraint fk_pending_version foreign key (pending_version_id) references section_versions(id) on delete set null;

-- ============================================
-- 9. Document Versions (snapshots)
-- ============================================
create table document_versions (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references documents on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  version_label text not null,
  storage_path text,
  section_version_map jsonb,
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now()
);

alter table document_versions enable row level security;

-- ============================================
-- 10. Document Facts
-- ============================================
create table document_facts (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references documents on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  key text not null,
  value text not null,
  data_type text not null default 'text',
  confidence real not null default 1.0,
  expose_value_to_model boolean not null default true,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(document_id, key)
);

alter table document_facts enable row level security;

-- ============================================
-- 11. Document State Objects
-- ============================================
create table document_state_objects (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references documents on delete cascade unique,
  org_id uuid not null references organizations on delete cascade,
  glossary jsonb default '{}',
  entities jsonb default '{}',
  cross_references jsonb default '{}',
  style_profile jsonb default '{}',
  chapter_intent_cards jsonb default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table document_state_objects enable row level security;

-- ============================================
-- 12. Source Documents
-- ============================================
create table source_documents (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  project_id uuid references projects on delete set null,
  document_id uuid references documents on delete set null,
  file_name text not null,
  file_type text not null,
  file_size_bytes integer not null default 0,
  storage_path text not null,
  source_short_id text not null,
  summary text,
  chunker_config jsonb,
  status text not null default 'uploading' check (status in ('uploading', 'processing', 'ready', 'error')),
  created_at timestamptz not null default now(),
  unique(org_id, source_short_id)
);

alter table source_documents enable row level security;

-- ============================================
-- 13. Source Chunks
-- ============================================
create table source_chunks (
  id uuid primary key default uuid_generate_v4(),
  source_document_id uuid not null references source_documents on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  project_id uuid references projects on delete set null,
  chunk_index integer not null,
  content text not null,
  content_sha256 text not null,
  metadata jsonb default '{}',
  created_at timestamptz not null default now(),
  unique(org_id, project_id, source_document_id, chunk_index)
);

alter table source_chunks enable row level security;

-- ============================================
-- 14. Templates
-- ============================================
create table templates (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations on delete cascade,
  name text not null,
  description text,
  doc_type text not null,
  extraction_mode text,
  style_profile jsonb,
  source_document_id uuid references source_documents on delete set null,
  is_system boolean not null default false,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table templates enable row level security;

-- Add FK for documents.template_id
alter table documents
  add constraint fk_template foreign key (template_id) references templates(id) on delete set null;

-- ============================================
-- 15. Template Sections
-- ============================================
create table template_sections (
  id uuid primary key default uuid_generate_v4(),
  template_id uuid not null references templates on delete cascade,
  parent_section_id uuid references template_sections on delete set null,
  title text not null,
  depth integer not null default 0,
  order_index integer not null default 0,
  contract jsonb,
  skeleton jsonb,
  is_optional boolean not null default false,
  created_at timestamptz not null default now()
);

alter table template_sections enable row level security;

-- ============================================
-- 16. Jobs
-- ============================================
create table jobs (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references documents on delete cascade,
  org_id uuid not null references organizations on delete cascade,
  kind text not null check (kind in ('plan', 'generate', 'regenerate', 'review', 'extract_template')),
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed', 'cancelled')),
  job_spec jsonb,
  chapter_intent_cards jsonb,
  progress jsonb default '{}',
  started_at timestamptz,
  completed_at timestamptz,
  failure_reason text,
  error_details jsonb,
  created_by uuid not null references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table jobs enable row level security;

-- ============================================
-- 17. Job Steps
-- ============================================
create table job_steps (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references jobs on delete cascade,
  section_id uuid references document_sections on delete set null,
  chapter_id uuid references document_sections on delete set null,
  attempt_number integer not null default 1,
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  model_id text,
  output_compliance jsonb,
  failure_reason text,
  error_details jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table job_steps enable row level security;

-- Add FK for section_versions.job_step_id
alter table section_versions
  add constraint fk_job_step foreign key (job_step_id) references job_steps(id) on delete set null;

-- ============================================
-- 18. Document Locks
-- ============================================
create table document_locks (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references documents on delete cascade unique,
  job_id uuid references jobs on delete set null,
  owner text not null,
  mode text not null default 'generation' check (mode in ('generation', 'editing')),
  heartbeat_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table document_locks enable row level security;

-- ============================================
-- 19. Trusted Sources
-- ============================================
create table trusted_sources (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations on delete cascade,
  category text not null,
  domain text not null,
  name text not null,
  reliability_score real not null default 0.5,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

alter table trusted_sources enable row level security;

-- ============================================
-- 20. Notifications
-- ============================================
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  type text not null,
  title text not null,
  message text,
  document_id uuid references documents on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table notifications enable row level security;

-- ============================================
-- 21. Dashboard Widget Configs
-- ============================================
create table dashboard_widget_configs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users on delete cascade unique,
  org_id uuid not null references organizations on delete cascade,
  widgets jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table dashboard_widget_configs enable row level security;

-- ============================================
-- 22. Usage Logs
-- ============================================
create table usage_logs (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  job_id uuid references jobs on delete set null,
  job_step_id uuid references job_steps on delete set null,
  model_id text not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  operation text not null,
  created_at timestamptz not null default now()
);

alter table usage_logs enable row level security;

-- ============================================
-- 23. Invitations
-- ============================================
create table invitations (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations on delete cascade,
  email text not null,
  role text not null default 'viewer' check (role in ('admin', 'editor', 'viewer')),
  token text not null unique default encode(gen_random_bytes(32), 'hex'),
  invited_by uuid not null references auth.users,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table invitations enable row level security;

-- ============================================
-- RLS Policies
-- ============================================

-- Helper function to get user's org IDs
create or replace function get_user_org_ids()
returns setof uuid
language sql
security definer
stable
as $$
  select org_id from org_members where user_id = auth.uid()
$$;

-- Organizations: members can read their orgs
create policy "org_members_read" on organizations
  for select using (id in (select get_user_org_ids()));

-- Profiles: users can read all profiles, update own
create policy "profiles_read" on profiles for select using (true);
create policy "profiles_update" on profiles for update using (id = auth.uid());
create policy "profiles_insert" on profiles for insert with check (id = auth.uid());

-- Org members: members can read their org's members
create policy "org_members_read_policy" on org_members
  for select using (org_id in (select get_user_org_ids()));

-- User settings: users can manage their own settings
create policy "user_settings_all" on user_settings
  for all using (user_id = auth.uid());

-- Projects: org members can access
create policy "projects_select" on projects
  for select using (org_id in (select get_user_org_ids()));
create policy "projects_insert" on projects
  for insert with check (org_id in (select get_user_org_ids()));
create policy "projects_update" on projects
  for update using (org_id in (select get_user_org_ids()));
create policy "projects_delete" on projects
  for delete using (org_id in (select get_user_org_ids()));

-- Documents: org members can access
create policy "documents_select" on documents
  for select using (org_id in (select get_user_org_ids()));
create policy "documents_insert" on documents
  for insert with check (org_id in (select get_user_org_ids()));
create policy "documents_update" on documents
  for update using (org_id in (select get_user_org_ids()));
create policy "documents_delete" on documents
  for delete using (org_id in (select get_user_org_ids()));

-- Document sections: org access
create policy "sections_select" on document_sections
  for select using (org_id in (select get_user_org_ids()));
create policy "sections_insert" on document_sections
  for insert with check (org_id in (select get_user_org_ids()));
create policy "sections_update" on document_sections
  for update using (org_id in (select get_user_org_ids()));
create policy "sections_delete" on document_sections
  for delete using (org_id in (select get_user_org_ids()));

-- Section versions: org access
create policy "versions_select" on section_versions
  for select using (org_id in (select get_user_org_ids()));
create policy "versions_insert" on section_versions
  for insert with check (org_id in (select get_user_org_ids()));

-- Document versions: org access
create policy "doc_versions_select" on document_versions
  for select using (org_id in (select get_user_org_ids()));
create policy "doc_versions_insert" on document_versions
  for insert with check (org_id in (select get_user_org_ids()));

-- Document facts: org access
create policy "facts_select" on document_facts
  for select using (org_id in (select get_user_org_ids()));
create policy "facts_insert" on document_facts
  for insert with check (org_id in (select get_user_org_ids()));
create policy "facts_update" on document_facts
  for update using (org_id in (select get_user_org_ids()));
create policy "facts_delete" on document_facts
  for delete using (org_id in (select get_user_org_ids()));

-- DSO: org access
create policy "dso_select" on document_state_objects
  for select using (org_id in (select get_user_org_ids()));
create policy "dso_insert" on document_state_objects
  for insert with check (org_id in (select get_user_org_ids()));
create policy "dso_update" on document_state_objects
  for update using (org_id in (select get_user_org_ids()));

-- Source documents: org access
create policy "source_docs_select" on source_documents
  for select using (org_id in (select get_user_org_ids()));
create policy "source_docs_insert" on source_documents
  for insert with check (org_id in (select get_user_org_ids()));
create policy "source_docs_update" on source_documents
  for update using (org_id in (select get_user_org_ids()));
create policy "source_docs_delete" on source_documents
  for delete using (org_id in (select get_user_org_ids()));

-- Source chunks: org access
create policy "chunks_select" on source_chunks
  for select using (org_id in (select get_user_org_ids()));
create policy "chunks_insert" on source_chunks
  for insert with check (org_id in (select get_user_org_ids()));

-- Templates: system templates or org templates
create policy "templates_select" on templates
  for select using (is_system = true or org_id in (select get_user_org_ids()));
create policy "templates_insert" on templates
  for insert with check (org_id in (select get_user_org_ids()));
create policy "templates_update" on templates
  for update using (org_id in (select get_user_org_ids()));

-- Template sections: through template access
create policy "template_sections_select" on template_sections
  for select using (template_id in (
    select id from templates where is_system = true or org_id in (select get_user_org_ids())
  ));
create policy "template_sections_insert" on template_sections
  for insert with check (template_id in (
    select id from templates where org_id in (select get_user_org_ids())
  ));

-- Jobs: org access
create policy "jobs_select" on jobs
  for select using (org_id in (select get_user_org_ids()));
create policy "jobs_insert" on jobs
  for insert with check (org_id in (select get_user_org_ids()));
create policy "jobs_update" on jobs
  for update using (org_id in (select get_user_org_ids()));

-- Job steps: through job access
create policy "job_steps_select" on job_steps
  for select using (job_id in (
    select id from jobs where org_id in (select get_user_org_ids())
  ));
create policy "job_steps_insert" on job_steps
  for insert with check (job_id in (
    select id from jobs where org_id in (select get_user_org_ids())
  ));

-- Document locks: org access
create policy "locks_select" on document_locks
  for select using (document_id in (
    select id from documents where org_id in (select get_user_org_ids())
  ));
create policy "locks_insert" on document_locks
  for insert with check (document_id in (
    select id from documents where org_id in (select get_user_org_ids())
  ));
create policy "locks_delete" on document_locks
  for delete using (document_id in (
    select id from documents where org_id in (select get_user_org_ids())
  ));

-- Trusted sources: system or org
create policy "trusted_sources_select" on trusted_sources
  for select using (is_system = true or org_id in (select get_user_org_ids()));
create policy "trusted_sources_insert" on trusted_sources
  for insert with check (org_id in (select get_user_org_ids()));
create policy "trusted_sources_delete" on trusted_sources
  for delete using (org_id in (select get_user_org_ids()));

-- Notifications: user's own
create policy "notifications_select" on notifications
  for select using (user_id = auth.uid());
create policy "notifications_update" on notifications
  for update using (user_id = auth.uid());

-- Dashboard widgets: user's own
create policy "widgets_all" on dashboard_widget_configs
  for all using (user_id = auth.uid());

-- Usage logs: org access
create policy "usage_logs_select" on usage_logs
  for select using (org_id in (select get_user_org_ids()));
create policy "usage_logs_insert" on usage_logs
  for insert with check (org_id in (select get_user_org_ids()));

-- Invitations: org access
create policy "invitations_select" on invitations
  for select using (org_id in (select get_user_org_ids()) or email = auth.email());
create policy "invitations_insert" on invitations
  for insert with check (org_id in (select get_user_org_ids()));

-- ============================================
-- Indexes
-- ============================================
create index idx_org_members_user on org_members(user_id);
create index idx_org_members_org on org_members(org_id);
create index idx_documents_org on documents(org_id);
create index idx_documents_project on documents(project_id);
create index idx_documents_status on documents(status);
create index idx_sections_document on document_sections(document_id);
create index idx_sections_order on document_sections(document_id, order_index);
create index idx_versions_section on section_versions(section_id);
create index idx_facts_document on document_facts(document_id);
create index idx_jobs_document on jobs(document_id);
create index idx_jobs_status on jobs(status);
create index idx_job_steps_job on job_steps(job_id);
create index idx_notifications_user on notifications(user_id, is_read);
create index idx_usage_logs_org on usage_logs(org_id, created_at);
create index idx_source_docs_document on source_documents(document_id);
create index idx_source_chunks_doc on source_chunks(source_document_id);

-- ============================================
-- Triggers for updated_at
-- ============================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at before update on organizations for each row execute function update_updated_at();
create trigger set_updated_at before update on profiles for each row execute function update_updated_at();
create trigger set_updated_at before update on user_settings for each row execute function update_updated_at();
create trigger set_updated_at before update on projects for each row execute function update_updated_at();
create trigger set_updated_at before update on documents for each row execute function update_updated_at();
create trigger set_updated_at before update on document_sections for each row execute function update_updated_at();
create trigger set_updated_at before update on document_facts for each row execute function update_updated_at();
create trigger set_updated_at before update on document_state_objects for each row execute function update_updated_at();
create trigger set_updated_at before update on templates for each row execute function update_updated_at();
create trigger set_updated_at before update on jobs for each row execute function update_updated_at();
create trigger set_updated_at before update on job_steps for each row execute function update_updated_at();
create trigger set_updated_at before update on dashboard_widget_configs for each row execute function update_updated_at();

-- ============================================
-- Auto-create profile on signup
-- ============================================
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.email));

  -- Auto-create personal org
  insert into organizations (name, slug)
  values (
    coalesce(new.raw_user_meta_data->>'display_name', 'My Organization'),
    new.id::text
  );

  -- Add user as owner of their personal org
  insert into org_members (org_id, user_id, role)
  values (
    (select id from organizations where slug = new.id::text),
    new.id,
    'owner'
  );

  -- Create default user settings
  insert into user_settings (user_id, org_id)
  values (
    new.id,
    (select id from organizations where slug = new.id::text)
  );

  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================
-- RPC: Get resume point for failed generation
-- ============================================
create or replace function get_resume_point(p_document_id uuid)
returns table (
  section_id uuid,
  section_title text,
  order_index integer,
  runtime_status text
) as $$
begin
  return query
    select ds.id, ds.title, ds.order_index, ds.runtime_status
    from document_sections ds
    where ds.document_id = p_document_id
      and ds.runtime_status in ('planned', 'queued', 'failed')
    order by ds.order_index
    limit 1;
end;
$$ language plpgsql security definer;

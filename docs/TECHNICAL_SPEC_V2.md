# Documentor -- Technical Specification

**Version:** 0.1.0
**Date:** 2026-02-17
**Status:** Living document reflecting current codebase state

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
   - 1.1 Technology Stack
   - 1.2 Architecture Diagram
   - 1.3 Project Configuration
   - 1.4 File Structure Tree
2. [Database Schema](#2-database-schema)
   - 2.1 Entity-Relationship Summary
   - 2.2 Table Reference
   - 2.3 RLS Security Model
   - 2.4 Database Functions & Triggers
3. [Authentication & Authorization](#3-authentication--authorization)
   - 3.1 Auth Flow
   - 3.2 Supabase Client Architecture
   - 3.3 Role-Based Access
4. [API Layer](#4-api-layer)
   - 4.1 API Design Patterns
   - 4.2 Complete Endpoint Reference
5. [State Management](#5-state-management)
   - 5.1 Store Architecture
   - 5.2 Store Reference
6. [UI Component Architecture](#6-ui-component-architecture)
   - 6.1 Component Hierarchy
   - 6.2 Layout System
   - 6.3 shadcn/ui Components
   - 6.4 Feature Components
7. [Editor System](#7-editor-system)
   - 7.1 TipTap Configuration
   - 7.2 Dockview Panel Architecture
   - 7.3 Layout Presets
   - 7.4 Widget Definitions
8. [AI & Generation Pipeline](#8-ai--generation-pipeline)
   - 8.1 AI Integration
   - 8.2 Generation Pipeline
   - 8.3 Validation Engine
   - 8.4 Background Jobs (Inngest)
9. [Type System](#9-type-system)
   - 9.1 Type Files
   - 9.2 Zod Schema Validation
10. [Constants & Configuration](#10-constants--configuration)
11. [Styling System](#11-styling-system)
    - 11.1 CSS Architecture
    - 11.2 Semantic Color System
    - 11.3 Theme Switching
12. [Page Routes](#12-page-routes)
    - 12.1 Route Map
    - 12.2 Route Groups
13. [Utilities](#13-utilities)
14. [Testing Infrastructure](#14-testing-infrastructure)

---

## 1. Architecture Overview

### 1.1 Technology Stack

| Layer              | Technology                        | Version   |
|--------------------|-----------------------------------|-----------|
| Framework          | Next.js (Turbopack)               | 16.1.6    |
| UI Library         | React                             | 19.2.3    |
| Language           | TypeScript                        | ^5        |
| CSS                | Tailwind CSS                      | ^4        |
| UI Components      | shadcn/ui + Radix UI              | ^3.8.4    |
| Rich Text Editor   | TipTap (+ tiptap-markdown)        | ^3.19.0   |
| Panel Layout       | dockview-react                    | ^4.13.1   |
| Backend/Auth       | Supabase (SSR + JS Client)        | ^2.95.3   |
| State Management   | Zustand                           | ^5.0.11   |
| Forms              | React Hook Form + Zod             | ^7.71.1 / ^4.3.6 |
| AI                 | Google Generative AI (Gemini)     | ^0.24.1   |
| Background Jobs    | Inngest                           | ^3.51.0   |
| Export: DOCX       | docx                              | ^9.5.1    |
| Export: PDF        | Puppeteer                         | ^24.37.2  |
| Markdown           | remark + remark-html              | ^15.0.1   |
| Animations         | Framer Motion                     | ^12.34.0  |
| Icons              | Lucide React                      | ^0.563.0  |
| Toast              | Sonner                            | ^2.0.7    |
| Theme              | next-themes                       | ^0.4.6    |
| Testing: Unit      | Vitest + Testing Library          | ^4.0.18   |
| Testing: E2E       | Playwright                        | ^1.58.2   |
| Code Highlight     | lowlight                          | ^3.3.0    |

### 1.2 Architecture Diagram

```
+----------------------------------------------------------------------+
|                           BROWSER                                     |
|                                                                       |
|  +------------------+  +------------------+  +--------------------+   |
|  |  Auth Pages      |  |  Marketing Pages |  |  App Shell         |   |
|  |  (auth) group    |  |  (marketing)     |  |  (app) group       |   |
|  |  - Login         |  |  - Landing       |  |  - TopNav          |   |
|  |  - Signup        |  |  - Pricing       |  |  - LeftSidebar     |   |
|  |  - Forgot Pwd    |  |  - Features      |  |  - Breadcrumbs     |   |
|  |  - Accept Invite |  |                  |  |  - Page Content    |   |
|  +------------------+  +------------------+  +--------------------+   |
|                                                                       |
|  +-------------------------------+  +------------------------------+  |
|  |  Zustand Stores               |  |  API Client (fetch wrapper)  |  |
|  |  - EditorStore                |  |  api.get/post/patch/put/del  |  |
|  |  - DocumentStore              |  |  Auto 401 redirect           |  |
|  |  - SidebarStore (persisted)   |  |  Response unwrapping         |  |
|  |  - CreationStore (persisted)  |  +------------------------------+  |
|  |  - GenerationStore            |                                    |
|  |  - LayoutRegistryStore        |                                    |
|  |  - PolicyStore                |                                    |
|  |  - NotificationStore          |                                    |
|  +-------------------------------+                                    |
+----------------------------------------------------------------------+
                              |  HTTP /api/v1/*
                              v
+----------------------------------------------------------------------+
|                        NEXT.JS SERVER                                 |
|                                                                       |
|  +----------------------------+  +-------------------------------+    |
|  |  Route Handlers (API)      |  |  Server Components            |    |
|  |  - Auth check (getUser())  |  |  - Layouts (force-dynamic)    |    |
|  |  - Zod validation          |  |  - Error boundaries           |    |
|  |  - Supabase queries (RLS)  |  |  - Auth callback route        |    |
|  |  - Logger                  |  +-------------------------------+    |
|  |  - Audit trail             |                                       |
|  +----------------------------+                                       |
|                                                                       |
|  +----------------------------+  +-------------------------------+    |
|  |  Inngest Functions         |  |  AI / Generation Pipeline     |    |
|  |  - plan-document           |  |  - Gemini client              |    |
|  |  - generate-document       |  |  - Context pack builder       |    |
|  |  - chapter-lane            |  |  - Prompt templates           |    |
|  |  - review-document         |  |  - Planner / Drafter          |    |
|  |  - extract-template        |  |  - Chapter drafter            |    |
|  +----------------------------+  |  - Validator / Reviewer        |    |
|                                  |  - Outline builder             |    |
|                                  +-------------------------------+    |
+----------------------------------------------------------------------+
                              |
                              v
+----------------------------------------------------------------------+
|                        SUPABASE                                       |
|                                                                       |
|  +-------------------+  +--------------------+  +-----------------+   |
|  |  PostgreSQL       |  |  Auth (GoTrue)     |  |  Storage        |   |
|  |  33 tables        |  |  - Email/Password  |  |  - Source docs  |   |
|  |  Row Level Sec.   |  |  - OAuth (Google,  |  |  - Exports      |   |
|  |  auto updated_at  |  |    GitHub, Azure)  |  +-----------------+   |
|  |  UUID PKs         |  |  - Email confirm   |                       |
|  +-------------------+  +--------------------+                       |
+----------------------------------------------------------------------+
```

### 1.3 Project Configuration

**TypeScript** (`tsconfig.json`):
- Target: ES2017, Module: ESNext (bundler resolution)
- Strict mode enabled
- Path alias: `@/*` maps to `./src/*`
- Incremental compilation enabled

**Next.js** (`next.config.ts`):
- Remote image patterns: `**.supabase.co`, `**.supabase.in`
- Server external packages: `@supabase/ssr`
- `x-powered-by` header disabled for security

**Vitest** (`vitest.config.ts`):
- Environment: Node
- Setup file: `__tests__/setup.ts`
- E2E tests excluded from unit runner
- Coverage via V8 provider
- HTML reporter output

### 1.4 File Structure Tree

```
src/
  app/
    globals.css                      # Tailwind + CSS variables + dockview theme
    layout.tsx                       # Root layout (ThemeProvider, fonts, Toaster)
    error.tsx                        # Root error boundary
    (auth)/
      layout.tsx                     # Centered card layout
      login/page.tsx
      signup/page.tsx
      forgot-password/page.tsx
      accept-invite/page.tsx
    (marketing)/
      layout.tsx                     # Navbar + Footer layout
      page.tsx                       # Landing page
    (app)/
      layout.tsx                     # AppShell (TopNav + LeftSidebar)
      error.tsx                      # App-level error boundary
      dashboard/page.tsx
      documents/
        page.tsx                     # Document list
        new/phase-1/page.tsx         # Creation wizard step 1
        new/phase-2/page.tsx         # Creation wizard step 2
        new/phase-3/page.tsx         # Creation wizard step 3
        [documentId]/
          page.tsx                   # Document editor (dockview)
          error.tsx                  # Document-level error boundary
          validate/page.tsx          # Standalone validation
          reports/page.tsx           # Validation reports history
      projects/
        page.tsx
        [projectId]/page.tsx
      templates/page.tsx
      policies/
        page.tsx                     # Policy dashboard
        list/page.tsx                # Policy list view
        new/phase-1..6/page.tsx      # 6-phase policy creation wizard
        [policyId]/
          page.tsx                   # Policy detail
          history/page.tsx           # Policy audit history
      compliance/
        page.tsx                     # Compliance overview
        gaps/page.tsx                # Gap analysis
      monitor/
        page.tsx                     # Change monitor dashboard
        alerts/page.tsx              # Change alerts feed
        settings/page.tsx            # Monitor source settings
      notifications/
        page.tsx                     # Notification center
        preferences/page.tsx         # Notification preferences
      settings/
        page.tsx                     # User settings
        logs/page.tsx                # Log viewer
        audit/page.tsx               # Audit trail viewer
      help/page.tsx
    auth/
      callback/route.ts             # OAuth callback handler
    api/v1/
      ... (54 route files)          # REST API endpoints
  components/
    ui/                              # 27 shadcn/ui primitives
    layout/                          # AppShell, TopNav, LeftSidebar, Breadcrumbs
    editor/                          # DocumentEditor, Toolbar, AI Assist, etc.
      dockview/                      # 12 files: panel system
    validation/                      # Validation sidebar, reports, annotations
    documents/creation/              # Type selector, template picker, QA wizard
    dashboard/                       # Dashboard widgets
    policies/                        # Policy CRUD components (10 files)
    compliance/                      # Coverage map, gap list, score
    monitor/                         # Change feed, manual form
    notifications/                   # Bell icon, notification list
    marketing/                       # Landing page sections (12 files)
    settings/                        # API keys, appearance, org members
    shared/                          # EmptyState, ErrorBoundary, Loading, Dropzone
    providers/                       # ThemeProvider
    import/                          # ImportDialog
    export/                          # ExportDialog
    help/                            # HelpDialog
    jobs/                            # JobStatusPanel
  lib/
    stores/                          # 8 Zustand stores
    hooks/                           # 5 custom hooks
    utils/                           # 11 utility modules
    schemas/index.ts                 # 30+ Zod schemas
    constants/                       # 8 constant files
    supabase/                        # 4 files: server, client, admin, types
    ai/                              # Gemini client, context pack, prompts
    generation/                      # Planner, drafter, reviewer, state machine
    validation/                      # Universal checks, continuity checker
    editor/                          # Font size TipTap extension
  inngest/                           # 5 background job functions + client
  types/                             # 9 type definition files
  hooks/                             # use-mobile.ts
```

---

## 2. Database Schema

### 2.1 Entity-Relationship Summary

The database spans 3 migrations (33 tables total) organized into these domains:

**Core Platform:**
Organizations -> Profiles -> OrgMembers -> UserSettings

**Document Management:**
Projects -> Documents -> DocumentSections -> SectionVersions -> DocumentVersions
Documents -> DocumentFacts, DocumentStateObjects, DocumentLocks
Documents -> SourceDocuments -> SourceChunks
Templates -> TemplateSections

**AI & Jobs:**
Jobs -> JobSteps -> SectionVersions
UsageLogs (token tracking)

**Policy Management (Migration 3):**
Departments -> Policies -> PolicyDocuments (join to Documents)
Policies -> PolicyReviews -> ReviewComments
ChangeSources -> ChangeEvents -> ChangeImpacts (linked to Policies)
NotificationPreferences
AuditLog

**System:**
Notifications, DashboardWidgetConfigs, Invitations, TrustedSources, ValidationReports

### 2.2 Table Reference

| # | Table | Primary Domain | Key Columns | Notes |
|---|-------|---------------|-------------|-------|
| 1 | `organizations` | Core | name, slug, tier (free/pro/enterprise), daily_token_limit, industry, country | Tier-based token budgets |
| 2 | `profiles` | Core | display_name, avatar_url, department_id, role | Extends auth.users |
| 3 | `org_members` | Core | org_id, user_id, role (owner/admin/editor/viewer) | Unique per org+user |
| 4 | `user_settings` | Core | gemini_api_key_encrypted, tavily_api_key_encrypted, theme, density, preferences | Per-user per-org settings |
| 5 | `projects` | Docs | name, description, created_by | Document grouping |
| 6 | `documents` | Docs | title, doc_type, description, global_prompt, template_id, status (draft/generating/review/complete) | Core document entity |
| 7 | `document_sections` | Docs | document_id, parent_section_id, chapter_id, title, depth, order_index, contract (JSONB), skeleton (JSONB), active_version_id, runtime_status | Hierarchical sections |
| 8 | `section_versions` | Docs | section_id, content, content_html, edit_source (ai/manual/import), version_number, cited_source_chunk_ids, context_used | Immutable version records |
| 9 | `document_versions` | Docs | version_label, storage_path, section_version_map (JSONB) | Snapshot of all section versions |
| 10 | `document_facts` | Docs | key, value, data_type, confidence, expose_value_to_model, source | Key-value facts for AI context |
| 11 | `document_state_objects` | Docs | glossary, entities, cross_references, style_profile, chapter_intent_cards | Document-level AI state |
| 12 | `source_documents` | Docs | file_name, file_type, storage_path, source_short_id, summary, status | Uploaded reference files |
| 13 | `source_chunks` | Docs | chunk_index, content, content_sha256, metadata | Chunked source content |
| 14 | `templates` | Docs | name, doc_type, extraction_mode, style_profile, is_system | Document structure templates |
| 15 | `template_sections` | Docs | template_id, parent_section_id, title, depth, order_index, contract, is_optional | Template structure |
| 16 | `jobs` | AI | document_id, kind (plan/generate/regenerate/review/extract_template), status, job_spec, progress, failure_reason | Background AI jobs |
| 17 | `job_steps` | AI | job_id, section_id, attempt_number, prompt_tokens, completion_tokens, model_id | Per-section job tracking |
| 18 | `document_locks` | AI | document_id (unique), job_id, owner, mode (generation/editing), heartbeat_at | Pessimistic locking |
| 19 | `trusted_sources` | System | category, domain, name, reliability_score, is_system | Approved citation sources |
| 20 | `notifications` | System | user_id, type, title, message, document_id, policy_id, change_event_id, review_id, is_read | In-app notifications |
| 21 | `dashboard_widget_configs` | System | user_id, widgets (JSONB) | Dashboard layout per user |
| 22 | `usage_logs` | System | model_id, prompt_tokens, completion_tokens, operation | Token usage tracking |
| 23 | `invitations` | System | email, role, token (32-byte hex), expires_at, accepted_at | Org invitation tokens |
| 24 | `validation_reports` | Validation | document_id, checks_run, document_level, per_section, error/warning/passed counts | Persisted validation snapshots |
| 25 | `departments` | Policy | name, description, policy_domains[] | Organizational units |
| 26 | `policies` | Policy | department_id, domain, title, status (draft/in_review/approved/published/needs_update/retired), version, owner_id, reviewer_id, compliance_frameworks[], review_cycle_days, next_review_at | Policy lifecycle |
| 27 | `policy_documents` | Policy | policy_id, document_id, document_role, order_index, is_required | Many-to-many join |
| 28 | `change_sources` | Monitor | source_type, config, domains[], scan_frequency, last_scanned_at | External change feeds |
| 29 | `change_events` | Monitor | event_type, severity (critical..informational), status (new..resolved), affected_domains[] | Detected changes |
| 30 | `change_impacts` | Monitor | change_event_id, policy_id, impact_summary, affected_sections[], action_taken | Impact assessment |
| 31 | `policy_reviews` | Review | policy_id, reviewer_id, status (pending/in_progress/approved/changes_requested/rejected), review_type | Approval workflow |
| 32 | `review_comments` | Review | review_id, document_id, section_id, content, is_resolved | Inline review comments |
| 33 | `notification_preferences` | System | notification_type, in_app, email, email_frequency | Per-type notification settings |
| 34 | `audit_log` | System | action, resource_type, resource_id, details (JSONB), ip_address | Immutable audit trail |

### 2.3 RLS Security Model

All tables have RLS enabled. The security model follows these patterns:

**Organization-scoped (most tables):** Access granted when `org_id IN (SELECT get_user_org_ids())`. The `get_user_org_ids()` helper function returns all org IDs where the current user has membership.

**User-scoped:** `profiles`, `user_settings`, `notifications`, `dashboard_widget_configs`, `notification_preferences` -- restricted to `auth.uid()`.

**System visibility:** `templates` and `trusted_sources` with `is_system = true` are readable by all authenticated users.

**Role-restricted writes:** `departments`, `change_sources` -- write operations require `owner` or `admin` role. `policies` deletion requires `owner` or `admin`.

**Transitive access:** `job_steps` through `jobs`, `template_sections` through `templates`, `policy_documents` through `policies`, `change_impacts` through `change_events`, `review_comments` through `policy_reviews`.

### 2.4 Database Functions & Triggers

| Function | Purpose |
|----------|---------|
| `get_user_org_ids()` | Returns org IDs for the current user (security definer) |
| `update_updated_at()` / `update_updated_at_column()` | Auto-sets `updated_at` on UPDATE |
| `handle_new_user()` | On auth.users INSERT: creates profile, personal org, org membership, user settings |
| `get_resume_point(p_document_id)` | Returns the first section with status planned/queued/failed for generation resume |

**Indexes:** 14 indexes covering foreign keys, status columns, and common query patterns (e.g., `idx_notifications_user(user_id, is_read)`, `idx_policies_next_review` partial index).

---

## 3. Authentication & Authorization

### 3.1 Auth Flow

Authentication is handled entirely by Supabase Auth with three provider types:

1. **Email/Password:** Traditional email + password with optional email confirmation. Minimum 8-character password requirement enforced via Zod schema.

2. **OAuth Providers:** Google, GitHub, and Microsoft (Azure AD). OAuth redirects to `/auth/callback` which exchanges the code for a session.

3. **Email Confirmation:** On signup, if no session is returned, a confirmation email is sent. The redirect URL is `{origin}/auth/callback`.

**Auth Callback** (`src/app/auth/callback/route.ts`): Server-side route that exchanges the OAuth code for a session and redirects to `/dashboard` on success or `/login?error=auth_callback_error` on failure.

**Session Management:** The API client (`src/lib/utils/api-client.ts`) detects 401 responses and automatically redirects to `/login?redirectTo={currentPath}`.

### 3.2 Supabase Client Architecture

Three client variants exist:

| Client | File | Usage | Auth |
|--------|------|-------|------|
| Server Client | `src/lib/supabase/server.ts` | API routes, Server Components | RLS-scoped via cookies |
| Browser Client | `src/lib/supabase/client.ts` | Client components (auth UI) | RLS-scoped via browser |
| Admin Client | `src/lib/supabase/admin.ts` | Background jobs only | Bypasses RLS (service role) |

All clients are typed with `Database` generic for full type safety.

### 3.3 Role-Based Access

Four roles in `org_members`: `owner`, `admin`, `editor`, `viewer`. Role checks happen at the RLS policy level (PostgreSQL) and optionally in API route handlers. Department writes require `owner`/`admin`; policy deletion requires `owner`/`admin`.

---

## 4. API Layer

### 4.1 API Design Patterns

All API routes follow a consistent pattern:

1. **Auth check:** `const { data: { user } } = await supabase.auth.getUser()` -- return 401 if null.
2. **Input validation:** Zod schema `.safeParse(body)` -- return 400 with `{ error, details }` on failure.
3. **Org resolution:** Fetch `org_members` to get `org_id` for the current user.
4. **Database operation:** Supabase client with RLS (queries are automatically scoped).
5. **Response:** `{ data }` wrapper on success; `{ error }` on failure.
6. **Logging:** `logger.info/warn/error/api()` throughout.

The client-side `api` helper (`src/lib/utils/api-client.ts`) provides `get`, `post`, `patch`, `put`, `delete` methods that auto-prefix `/api/v1`, handle JSON serialization, unwrap `{ data }` responses, and redirect on 401.

### 4.2 Complete Endpoint Reference

#### Document Management

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/documents` | List all documents for user's org |
| POST | `/api/v1/documents` | Create a new document |
| GET | `/api/v1/documents/[documentId]` | Get document with sections, facts, DSO |
| PATCH | `/api/v1/documents/[documentId]` | Update document metadata |
| DELETE | `/api/v1/documents/[documentId]` | Delete a document |
| POST | `/api/v1/documents/import` | Import a document from file |
| GET | `/api/v1/documents/[documentId]/sections` | List sections (with active version content) |
| POST | `/api/v1/documents/[documentId]/sections` | Create a new section |
| PUT | `/api/v1/documents/[documentId]/sections` | Reorder sections (bulk) |
| GET | `/api/v1/documents/[documentId]/sections/[sectionId]` | Get single section |
| PATCH | `/api/v1/documents/[documentId]/sections/[sectionId]` | Update section metadata |
| DELETE | `/api/v1/documents/[documentId]/sections/[sectionId]` | Delete a section |
| GET | `/api/v1/documents/[documentId]/sections/[sectionId]/versions` | List version history |
| POST | `/api/v1/documents/[documentId]/sections/[sectionId]/versions` | Create new version |
| POST | `/api/v1/documents/[documentId]/save` | Bulk save sections from editor |
| GET | `/api/v1/documents/[documentId]/facts` | List document facts |
| POST | `/api/v1/documents/[documentId]/facts` | Create/update a fact |
| GET | `/api/v1/documents/[documentId]/dso` | Get Document State Object |
| POST | `/api/v1/documents/[documentId]/detect-outline` | AI-powered outline detection |
| POST | `/api/v1/documents/[documentId]/validate` | Run validation checks |
| GET | `/api/v1/documents/[documentId]/validation-reports` | List saved validation reports |

#### Export & AI

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/export` | Export document (markdown, docx, pdf) |
| POST | `/api/v1/ai/inline` | Inline AI text operations (rewrite, expand, shorten, etc.) |
| POST | `/api/v1/wizard/outline` | AI-generated document outline |

#### Jobs & Sources

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/jobs` | List jobs for user's org |
| POST | `/api/v1/jobs` | Start a new job (plan/generate/review/etc.) |
| GET | `/api/v1/jobs/[jobId]` | Get job status and progress |
| GET | `/api/v1/sources` | List source documents |
| POST | `/api/v1/sources` | Upload a source document |
| GET | `/api/v1/templates` | List templates (system + org) |
| POST | `/api/v1/templates` | Create a template |
| GET | `/api/v1/projects` | List projects |
| POST | `/api/v1/projects` | Create a project |
| GET | `/api/v1/usage` | Get usage statistics |

#### Policy Management

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/policies` | List policies (filterable by status, department, domain, owner) |
| POST | `/api/v1/policies` | Create a policy |
| GET | `/api/v1/policies/[policyId]` | Get policy detail |
| PATCH | `/api/v1/policies/[policyId]` | Update policy |
| DELETE | `/api/v1/policies/[policyId]` | Delete policy |
| POST | `/api/v1/policies/[policyId]/submit-review` | Submit for review |
| POST | `/api/v1/policies/[policyId]/approve` | Approve a policy |
| POST | `/api/v1/policies/[policyId]/request-changes` | Request changes |
| POST | `/api/v1/policies/[policyId]/publish` | Publish a policy |
| POST | `/api/v1/policies/[policyId]/retire` | Retire a policy |
| GET | `/api/v1/policies/[policyId]/documents` | List linked documents |
| POST | `/api/v1/policies/[policyId]/documents` | Link a document |
| PATCH | `/api/v1/policies/[policyId]/documents/[docId]` | Update link metadata |
| DELETE | `/api/v1/policies/[policyId]/documents/[docId]` | Unlink a document |
| GET | `/api/v1/policies/[policyId]/reviews` | List reviews |
| POST | `/api/v1/policies/[policyId]/reviews` | Create a review |
| GET | `/api/v1/policies/[policyId]/audit` | Get audit trail for policy |

#### Reviews & Comments

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/reviews/[reviewId]` | Get review details |
| PATCH | `/api/v1/reviews/[reviewId]` | Update review status |
| GET | `/api/v1/reviews/[reviewId]/comments` | List comments |
| POST | `/api/v1/reviews/[reviewId]/comments` | Add comment |
| PATCH | `/api/v1/reviews/[reviewId]/comments/[commentId]` | Update/resolve comment |

#### Change Monitoring

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/changes` | List change events |
| POST | `/api/v1/changes` | Create manual change event |
| GET | `/api/v1/changes/[changeId]` | Get change detail |
| PATCH | `/api/v1/changes/[changeId]` | Update change status |
| GET | `/api/v1/changes/[changeId]/impacts` | List impacts |
| POST | `/api/v1/changes/[changeId]/impacts` | Create impact assessment |
| PATCH | `/api/v1/changes/[changeId]/impacts/[impactId]` | Update impact action |
| GET | `/api/v1/monitor/sources` | List change sources |
| POST | `/api/v1/monitor/sources` | Create change source |
| PATCH | `/api/v1/monitor/sources/[sourceId]` | Update source |
| DELETE | `/api/v1/monitor/sources/[sourceId]` | Delete source |
| POST | `/api/v1/monitor/sources/[sourceId]/scan` | Trigger manual scan |

#### Departments, Compliance, Notifications, Audit

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/departments` | List departments |
| POST | `/api/v1/departments` | Create department |
| PATCH | `/api/v1/departments/[departmentId]` | Update department |
| DELETE | `/api/v1/departments/[departmentId]` | Delete department |
| GET | `/api/v1/departments/[departmentId]/members` | List department members |
| GET | `/api/v1/compliance/coverage` | Compliance coverage matrix |
| GET | `/api/v1/compliance/gaps` | Gap analysis |
| GET | `/api/v1/compliance/score` | Compliance score |
| GET | `/api/v1/notifications` | List notifications |
| POST | `/api/v1/notifications/[notificationId]/read` | Mark as read |
| POST | `/api/v1/notifications/mark-all-read` | Mark all as read |
| GET | `/api/v1/notifications/preferences` | Get notification preferences |
| PUT | `/api/v1/notifications/preferences` | Update preferences |
| GET | `/api/v1/audit` | Query audit log |
| GET | `/api/v1/users/settings` | Get user settings |
| PATCH | `/api/v1/users/settings` | Update user settings |
| POST | `/api/v1/inngest` | Inngest webhook receiver |

---

## 5. State Management

### 5.1 Store Architecture

All stores use Zustand v5 with the `create` function. Two stores use the `persist` middleware for localStorage persistence. Stores follow a common pattern: typed interface, initial state object, setter functions, and a `reset()` method.

### 5.2 Store Reference

| Store | File | Persisted | Purpose |
|-------|------|-----------|---------|
| `useEditorStore` | `editor-store.ts` | No | TipTap editor instance, documentId, activeSection, validation state, highlight target, source/rich view mode |
| `useDocumentStore` | `document-store.ts` | No | Current document, sections, facts, DSO, versions, loading/error state |
| `useSidebarStore` | `sidebar-store.ts` | Yes (`documentor-sidebar`) | Sidebar open/collapsed state |
| `useCreationStore` | `creation-store.ts` | Yes (`documentor-creation`) | 3-phase document creation wizard state: doc type, template, title, Q&A answers, context sources, facts, outline, chapter intent cards |
| `useGenerationStore` | `generation-store.ts` | No | Active job, progress tracking, per-section runtime status, isGenerating flag |
| `useLayoutRegistryStore` | `layout-registry-store.ts` | No | Dockview page registration: presets, widget definitions, visibility set, callbacks for preset switching/widget toggling |
| `usePolicyStore` | `policy-store.ts` | No | Current policy, policies list, departments, policy documents, reviews, change impacts, filter state |
| `useNotificationStore` | `notification-store.ts` | No | Notifications list, unread count, mark-as-read operations |

---

## 6. UI Component Architecture

### 6.1 Component Hierarchy

```
RootLayout (ThemeProvider, Toaster)
  |
  +-- (auth) Layout
  |     +-- LoginPage, SignupPage, ForgotPasswordPage, AcceptInvitePage
  |
  +-- (marketing) Layout (Navbar + Footer)
  |     +-- LandingPage (HeroSection, LogoBar, FeaturesSection, HowItWorks,
  |                       Testimonials, PricingSection, CTASection)
  |
  +-- (app) Layout (AppShell)
        +-- TopNav (theme toggle, NotificationBell, user menu, Breadcrumbs)
        +-- LeftSidebar (nav items, DocumentSwitcher, SidebarLayoutSection)
        +-- Page Content
              +-- DashboardPage (RecentDocs, QuickCreate, UsageStats, ActivityFeed, etc.)
              +-- DocumentsPage (document list)
              +-- DocumentEditor (DockviewEditorLayout)
              +-- PolicyDashboard, PolicyList, PolicyDetail, etc.
              +-- CompliancePage, GapsPage
              +-- MonitorPage, AlertsPage, MonitorSettingsPage
              +-- NotificationsPage, PreferencesPage
              +-- SettingsPage, LogsPage, AuditPage
```

### 6.2 Layout System

**AppShell** (`src/components/layout/app-shell.tsx`): Flex column with TopNav on top, then a flex row with LeftSidebar and main content area.

**TopNav** (`src/components/layout/top-nav.tsx`): Contains mobile menu toggle, logo, breadcrumbs (desktop), theme switcher dropdown, notification bell, and user menu dropdown (profile, settings, logout).

**LeftSidebar** (`src/components/layout/left-sidebar.tsx`):
- Desktop: Persistent sidebar (60px collapsed, 240px expanded) with collapse toggle
- Mobile: Sheet overlay (264px)
- Contains 10 navigation items: Dashboard, Projects, Documents, New Document, Document Editor (with document switcher popover), Policies, Compliance, Change Monitor, Templates, Settings, Help
- Includes `SidebarLayoutSection` for dockview preset/widget management when on editor pages

### 6.3 shadcn/ui Components (27 primitives)

accordion, alert-dialog, avatar, badge, breadcrumb, button, card, checkbox, collapsible, command, dialog, dropdown-menu, form, input, label, popover, progress, scroll-area, select, separator, sheet, sidebar, skeleton, sonner (toast), switch, table, tabs, textarea, tooltip

### 6.4 Feature Components

**Document Creation** (4 files): TypeSelector, TemplatePicker, GuidedQA (with SpeechButton), ContextDrawer, ReviewFacts, ReviewOutline

**Editor** (8 files): DocumentEditor, EditorToolbar, SlashCommandMenu, AIAssistPanel, SideBySide, OutlineSidebar, RightPanel, VersionHistoryDialog, URLInputDialog

**Validation** (5 files): ValidationSidebar, ValidationReport, SectionCard, CheckSelectionSidebar, FixDiffView, InlineAnnotations

**Dashboard** (5 files): RecentDocs, QuickCreate, UsageStats, ActivityFeed, EditorShortcut, ValidatorShortcut

**Policies** (10 files): PolicyDashboard, PolicyList, PolicyCard, LifecycleBar, PolicyDetailHeader, PolicyDocumentsTab, PolicyReviewsTab, PolicyChangesTab, PolicyAuditTab, plus creation wizard components

**Compliance** (3 files): CoverageMap, GapList, ComplianceScore

**Monitor** (2 files): ChangeFeed, ManualChangeForm

**Notifications** (2 files): NotificationBell, NotificationList

**Marketing** (12 files): Navbar, Footer, HeroSection, LogoBar, FeaturesSection, HowItWorks, Testimonials, PricingSection, CTASection, AnimatedEditor, FeatureCard, TestimonialCard, PricingCard, SectionWrapper

**Settings** (3 files): APIKeysForm, AppearanceSettings, OrgMembers

**Shared** (4 files): EmptyState, ErrorBoundary, Loading, Dropzone

---

## 7. Editor System

### 7.1 TipTap Configuration

The document editor (`src/components/editor/document-editor.tsx`) uses TipTap with 20 extensions:

| Extension | Configuration |
|-----------|--------------|
| StarterKit | Headings h1-h6 |
| Placeholder | "Start writing or use / for commands..." |
| Typography | Smart quotes, dashes |
| Underline | -- |
| TextAlign | heading, paragraph types |
| Highlight | multicolor: true |
| Link | openOnClick: false, brand-colored underline |
| Image | -- |
| Table | resizable: true |
| TableRow, TableCell, TableHeader | -- |
| TaskList + TaskItem | nested: true |
| TextStyle + Color | -- |
| Subscript, Superscript | -- |
| FontSize | Custom extension (`src/lib/editor/font-size-extension.ts`) |
| Markdown | html: true, transformPastedText: true |

**Content Loading:** Sections are fetched via `useDocument()` hook, sorted by `order_index`, and assembled into markdown. Each section becomes a heading (depth-mapped) followed by its active version content. The `tiptap-markdown` extension auto-converts markdown to ProseMirror nodes.

**ProseMirror Plugins:**
1. **Section ID Plugin:** Decorates heading nodes with `data-section-id` attributes by matching heading text to section titles
2. **Highlight Plugin:** Applies `.section-highlight` CSS class to nodes matching the store's `highlightTarget`. Cleared on user edits.

**Slash Commands:** Detected by watching for `/` at line start, renders a `SlashCommandMenu` component at cursor coordinates.

**Source View Mode:** Toggle between rich editor and raw markdown textarea. Syncs content bidirectionally using tiptap-markdown's `getMarkdown()` and `setContent()`.

**AI Assist Integration:** Listens for custom `ai-assist-accept` events to inject AI-generated text into the source view.

### 7.2 Dockview Panel Architecture

The editor uses `dockview-react` for a flexible, draggable panel system:

**Component Map** (`panel-components.tsx` -- 10 panels):

| Panel ID | Component | Description |
|----------|-----------|-------------|
| `toolbar` | EditorToolbarPanel | Formatting toolbar |
| `outline` | OutlineSidebarPanel | Document section outline |
| `editor` | DocumentEditorPanel | Main TipTap editor |
| `validation` | ValidationSidebarPanel | Validation checks/results |
| `aiAssist` | AIAssistPanelWidget | AI text operations |
| `jobStatus` | JobStatusPanelWidget | Background job monitoring |
| `policyContext` | PolicyContextPanelWidget | Policy metadata display |
| `complianceMapping` | ComplianceMappingPanelWidget | Compliance framework mapping |
| `changeAlerts` | ChangeAlertsPanelWidget | Change event alerts |
| `reviewComments` | ReviewCommentsPanelWidget | Review comments |

All panels are wrapped in `WidgetWrapper` and receive `documentId` via dockview params.

**Layout Persistence** (`use-layout-persistence.ts`): Saves/loads layout state to localStorage. Supports named presets (save/load/delete).

**Mobile Fallback** (`mobile-fallback.tsx`): On mobile devices, falls back to a non-dockview layout.

**Theme:** Custom CSS theme class `dv-documentor-theme` with 8px gap between panels.

### 7.3 Layout Presets

| Preset | Description | Panels |
|--------|-------------|--------|
| Default | Full workspace | Toolbar (top) + Outline (left) + Editor (center) + [Validation, AI Assist, Jobs] tabbed (right) |
| Writing | Distraction-free | Toolbar (top) + Editor (full width) |
| Review | Review focus | Toolbar (top) + Outline (left) + Editor (center) + AI Assist (right) |
| Validation | QA focus | Toolbar (top) + Outline (left) + Editor (center) + Validation (right) + Jobs (below right) |

Presets are applied imperatively via `DockviewApi.addPanel()` calls with explicit sizes.

### 7.4 Widget Definitions

10 widgets defined with IDs, labels, icons, and default positions:
- `toolbar` (always visible), `editor` (always visible): Core widgets
- `outline`, `validation`, `aiAssist`, `jobStatus`: Standard widgets
- `policyContext`, `complianceMapping`, `changeAlerts`, `reviewComments`: Policy management widgets

The `LayoutRegistryStore` connects the sidebar's widget manager to the dockview API, enabling widget toggle and preset switching from the sidebar.

---

## 8. AI & Generation Pipeline

### 8.1 AI Integration

**Gemini Client** (`src/lib/ai/gemini.ts`): Wraps `@google/generative-ai` for Google Gemini API calls.

**Context Pack** (`src/lib/ai/context-pack.ts`): Assembles the full context for AI generation, including:
- Global context: facts, glossary, global prompt
- Chapter context: intent card, previous chapter summaries, outline, allocated facts
- Local context: section title, contract, skeleton, previous sections
- DSO summary: glossary, entities, cross-references, style fingerprint

**Prompt Templates** (`src/lib/ai/prompts/`):
- `planner.ts` -- Document planning prompts
- `drafter.ts` -- Section drafting prompts
- `chapter-drafter.ts` -- Chapter-level drafting prompts
- `continuity.ts` -- Continuity checking prompts
- `wizard.ts` -- Document creation wizard prompts
- `validator.ts` -- Validation check prompts

**Token Counter** (`src/lib/ai/token-counter.ts`): Estimates token usage for context budgeting.

### 8.2 Generation Pipeline

| Module | File | Purpose |
|--------|------|---------|
| Planner | `src/lib/generation/planner.ts` | Generates document plan from facts and outline |
| Drafter | `src/lib/generation/drafter.ts` | Drafts individual sections |
| Chapter Drafter | `src/lib/generation/chapter-drafter.ts` | Drafts entire chapters |
| Reviewer | `src/lib/generation/reviewer.ts` | Reviews and suggests fixes |
| Validator | `src/lib/generation/validator.ts` | Post-generation validation |
| Outline Builder | `src/lib/generation/outline-builder.ts` | Builds section outline from template or AI |
| State Machine | `src/lib/generation/state-machine.ts` | Manages section runtime status transitions |
| Job Manager | `src/lib/generation/job-manager.ts` | Orchestrates job lifecycle |
| Resume | `src/lib/generation/resume.ts` | Handles job resume after failure |

### 8.3 Validation Engine

**Universal Checks** (`src/lib/validation/universal-checks.ts`): Suite of validation checks including:
- `negative_constraints` -- Detects disallowed content
- `duplication` -- Finds duplicate content across sections
- `structure` -- Validates document structure
- `incomplete_content` -- Checks for placeholder/stub content
- `lazy_writing` -- Detects low-effort patterns
- `cross_references` -- Validates internal references
- `tone_consistency` -- Checks tone uniformity
- `thematic_repetition` -- Detects repeated themes
- `prose_quality` -- Assesses writing quality
- `section_length` -- Enforces word count constraints

**Continuity Checker** (`src/lib/validation/continuity-checker.ts`): AI-powered cross-section consistency analysis.

**Validation Profiles** per doc type (defined in `src/lib/constants/doc-types.ts`): Each document type has default checks and minimum word counts (e.g., `book` uses 500-word minimum and enables `prose_quality`).

### 8.4 Background Jobs (Inngest)

| Function | File | Purpose |
|----------|------|---------|
| `plan-document` | `inngest/functions/plan-document.ts` | AI document planning |
| `generate-document` | `inngest/functions/generate-document.ts` | Full document generation |
| `chapter-lane` | `inngest/functions/chapter-lane.ts` | Chapter-level parallel generation |
| `review-document` | `inngest/functions/review-document.ts` | AI review and fix suggestions |
| `extract-template` | `inngest/functions/extract-template.ts` | Extract template from existing document |

Inngest client and middleware: `src/inngest/client.ts`, `src/inngest/middleware.ts`. Webhook endpoint: `/api/v1/inngest`.

---

## 9. Type System

### 9.1 Type Files

| File | Contents |
|------|----------|
| `types/database.ts` | 29 type aliases derived from `Database['public']['Tables'][T]['Row']`, plus 14 enum types (DocType, DocumentStatus, MemberRole, etc.) |
| `types/api.ts` | API request/response interfaces: ApiResponse, PaginatedResponse, Create/Update DTOs for documents, sections, facts, jobs, sources, settings, export, inline AI |
| `types/editor.ts` | EditorConfig, SlashCommandItem, InlineAIAction, AIEditResult, SideBySideView, EditorSelection, SectionNode, ToolbarAction |
| `types/generation.ts` | ContextPack, ChapterIntentCard, SectionContract, SectionSkeleton, DSOSummary, EntityMap, CrossRef, StyleProfile, JobSpec, JobProgress, ValidationResult/Check, ContinuityIssue, ReviewFixPlan, RegenOp |
| `types/policy.ts` | PolicyStatus, Department, Policy, PolicyDocument, PolicyReview, ReviewComment, AuditLogEntry, DOCUMENT_ROLES constant |
| `types/change.ts` | ChangeSourceType, ChangeEventType, ChangeSeverity, ChangeEventStatus, ImpactAction, ChangeSource, ChangeEvent, ChangeImpact |
| `types/notification.ts` | NotificationType (11 types), EmailFrequency, NotificationPreference |
| `types/compliance.ts` | CoverageCell, CoverageMap, ComplianceGap, ComplianceScore |
| `types/speech-recognition.d.ts` | Web Speech API type declarations |

### 9.2 Zod Schema Validation

`src/lib/schemas/index.ts` exports 30+ Zod schemas covering all API input validation:

**Auth:** loginSchema, signupSchema, forgotPasswordSchema

**Documents:** createDocumentSchema (6 doc types), updateDocumentSchema, createSectionSchema (with nested contract/skeleton schemas), updateSectionSchema, reorderSectionsSchema, createFactSchema, updateFactSchema, bulkSaveSchema, createSectionVersionSchema

**Jobs & Sources:** startJobSchema (5 job kinds), addUrlSourceSchema, addNoteSourceSchema

**Templates:** createTemplateSchema

**Export & AI:** exportSchema (markdown/pdf/docx), inlineAISchema (6 action types)

**Settings:** userSettingsSchema, trustedSourceSchema, invitationSchema, widgetConfigSchema

**Policies:** createPolicySchema, updatePolicySchema, addPolicyDocumentSchema, updatePolicyDocumentSchema

**Reviews:** createReviewSchema, updateReviewSchema, createReviewCommentSchema

**Changes:** createChangeEventSchema, updateChangeEventSchema, updateChangeImpactSchema, createChangeSourceSchema, updateChangeSourceSchema

**Departments:** createDepartmentSchema, updateDepartmentSchema

**Notifications:** updateNotificationPrefsSchema

All schemas export corresponding TypeScript types via `z.infer<>`.

---

## 10. Constants & Configuration

| File | Contents |
|------|----------|
| `constants/doc-types.ts` | 6 document types (business_report, prd, book, legal, research, custom) with labels, icons, descriptions. Validation profiles per type with default checks and min word counts. |
| `constants/default-templates.ts` | Pre-built section structures for each doc type with titles, depths, contracts (purpose, min/max words) |
| `constants/question-banks.ts` | Per-doc-type Q&A questions for guided document creation. Each question has type (text/textarea/select/multiselect), section mapping, and required flag. |
| `constants/limits.ts` | System limits: 50MB max file, 20 files/doc, 500 sections/doc, 200 facts/doc, 128K context tokens, 8192 output tokens, 3 job retries, 3s poll interval, 30s lock heartbeat, 2min lock timeout, tier-based daily token budgets (100K/1M/10M) |
| `constants/trusted-sources.ts` | Default trusted citation sources |
| `constants/policy-domains.ts` | 14 policy domains (information-security, access-control, hr, legal, privacy, etc.) with preset domain groups (ISO 27001 Core, Full ISMS, Privacy Focus, HR Essentials) |
| `constants/compliance-frameworks.ts` | 8 compliance frameworks (ISO 27001, SOC 2, GDPR, HIPAA, PCI DSS, NIST CSF, CCPA, FedRAMP) with mapped policy domains |
| `constants/notification-types.ts` | 11 notification types with labels, descriptions, and default email frequency settings |

---

## 11. Styling System

### 11.1 CSS Architecture

`src/app/globals.css` imports:
1. `tailwindcss` -- Core Tailwind v4
2. `tw-animate-css` -- Animation utilities
3. `shadcn/tailwind.css` -- shadcn component styles
4. `dockview-react/dist/styles/dockview.css` -- Dockview panel styles
5. `@tailwindcss/typography` plugin -- Prose styling for editor content

Custom dark variant: `@custom-variant dark (&:is(.dark *))` -- applied via `.dark` class on `<html>`.

### 11.2 Semantic Color System

The theme uses OKLCH color space for all color definitions. Beyond the standard shadcn palette, three semantic color groups are defined:

| CSS Variable | Light | Dark | Tailwind Class |
|-------------|-------|------|----------------|
| `--brand` | Blue (oklch 0.546...) | Lighter blue | `text-brand`, `bg-brand` |
| `--success` | Green (oklch 0.627...) | Lighter green | `text-success`, `bg-success` |
| `--warning` | Amber (oklch 0.681...) | Lighter amber | `text-warning`, `bg-warning` |
| `--brand-subtle-bg` | Light blue bg | Dark blue bg | `bg-brand-subtle-bg` |
| `--brand-subtle-text` | Dark blue text | Light blue text | `text-brand-subtle-text` |
| `--success-subtle-bg/text` | Green variants | Green variants | `bg-success-subtle-bg`, etc. |
| `--warning-subtle-bg/text` | Amber variants | Amber variants | `bg-warning-subtle-bg`, etc. |

Both `:root` and `.dark` define all variables, eliminating the need for `dark:` variant classes.

**Custom utility:** `.text-gradient-brand` -- gradient text from brand to purple.

### 11.3 Theme Switching

Theme is managed by `next-themes` ThemeProvider in root layout with:
- `attribute="class"` (adds `.dark` class to `<html>`)
- `defaultTheme="system"` (follows OS preference)
- `enableSystem` (system preference detection)
- `disableTransitionOnChange` (prevents flash)

Fonts: Geist Sans (variable: `--font-geist-sans`) and Geist Mono (variable: `--font-geist-mono`).

---

## 12. Page Routes

### 12.1 Route Map

| Route | Group | Purpose |
|-------|-------|---------|
| `/` | (marketing) | Landing page |
| `/login` | (auth) | Login form (email/password + OAuth) |
| `/signup` | (auth) | Registration form |
| `/forgot-password` | (auth) | Password reset |
| `/accept-invite` | (auth) | Org invitation acceptance |
| `/dashboard` | (app) | Main dashboard with widgets |
| `/documents` | (app) | Document list view |
| `/documents/new/phase-1` | (app) | Create: Select doc type |
| `/documents/new/phase-2` | (app) | Create: Title, description, Q&A, context |
| `/documents/new/phase-3` | (app) | Create: Review facts and outline |
| `/documents/[documentId]` | (app) | Document editor (dockview) |
| `/documents/[documentId]/validate` | (app) | Standalone validation page |
| `/documents/[documentId]/reports` | (app) | Validation report history |
| `/projects` | (app) | Project list |
| `/projects/[projectId]` | (app) | Project detail |
| `/templates` | (app) | Template management |
| `/policies` | (app) | Policy dashboard |
| `/policies/list` | (app) | Policy list with filters |
| `/policies/new/phase-1..6` | (app) | 6-phase policy creation wizard |
| `/policies/[policyId]` | (app) | Policy detail (tabs: documents, reviews, changes, audit) |
| `/policies/[policyId]/history` | (app) | Policy audit history |
| `/compliance` | (app) | Compliance overview with coverage map |
| `/compliance/gaps` | (app) | Gap analysis |
| `/monitor` | (app) | Change monitoring dashboard |
| `/monitor/alerts` | (app) | Change alert feed |
| `/monitor/settings` | (app) | Monitor source configuration |
| `/notifications` | (app) | Notification center |
| `/notifications/preferences` | (app) | Notification preferences |
| `/settings` | (app) | User settings (API keys, appearance, org members) |
| `/settings/logs` | (app) | Client-side log viewer |
| `/settings/audit` | (app) | Audit trail viewer |
| `/help` | (app) | Help page |

### 12.2 Route Groups

| Group | Layout | Dynamic | Description |
|-------|--------|---------|-------------|
| `(auth)` | Centered card, 400px max | `force-dynamic` | Authentication pages |
| `(marketing)` | Navbar + Footer | Static | Public marketing pages |
| `(app)` | AppShell (TopNav + LeftSidebar) | `force-dynamic` | Authenticated app pages |

---

## 13. Utilities

| Module | File | Description |
|--------|------|-------------|
| Logger | `src/lib/utils/logger.ts` | Universal logger. Server: ANSI-colored console output. Client: localStorage ring buffer (500 entries) + console output. Methods: `debug`, `info`, `warn`, `error`, `api(method, path, status)`. Client utilities: `getLogs()`, `clearLogs()`, `getLogsByLevel()`. |
| Audit | `src/lib/utils/audit.ts` | Fire-and-forget audit log writer. Resolves current user and org, inserts into `audit_log` table. Silently handles errors. |
| API Client | `src/lib/utils/api-client.ts` | Typed fetch wrapper with `get`, `post`, `patch`, `put`, `delete`. Auto-prefixes `/api/v1`, unwraps `{ data }` responses, formats validation errors, redirects on 401. |
| Formatting | `src/lib/utils/formatting.ts` | `formatDate`, `formatDateTime`, `formatRelativeTime`, `formatTokens`, `formatFileSize`, `truncate`, `slugify`, `pluralize` |
| Tree Utils | `src/lib/utils/tree-utils.ts` | `buildTree()` -- converts flat section arrays into nested tree structures for outline rendering |
| Text Diff | `src/lib/utils/text-diff.ts` | `computeWordDiff(before, after)` -- LCS-based word-level diff producing equal/added/removed segments |
| Markdown to HTML | `src/lib/utils/markdown-to-html.ts` | `markdownToHtml(md)` -- remark pipeline. Skips conversion if content starts with `<`. |
| Validation Helpers | `src/lib/utils/validation-helpers.ts` | `extractDetailItems(check)` -- normalizes various validation detail formats (found, issues, matches, repeatedThemes) into uniform `DetailItem[]` |
| Validation Fix Mapper | `src/lib/utils/validation-fix-mapper.ts` | Maps validation failures to actionable fix suggestions |
| Editor Sections | `src/lib/utils/editor-sections.ts` | `scrollToSection(id)`, `scrollToIssue(id, searchText)`, `extractSectionContent()` -- DOM-level section utilities using `data-section-id` attributes |
| Usage Logger | `src/lib/utils/usage-logger.ts` | Token usage tracking for AI operations |

### Custom Hooks

| Hook | File | Description |
|------|------|-------------|
| `useDocument` | `src/lib/hooks/use-document.ts` | Fetches document with sections/facts/DSO, provides update/add operations. Syncs with DocumentStore. |
| `useGeneration` | `src/lib/hooks/use-generation.ts` | Generation lifecycle management |
| `useJobPolling` | `src/lib/hooks/use-job-polling.ts` | Polls job status at configured interval |
| `useSpeechToText` | `src/lib/hooks/use-speech-to-text.ts` | Web Speech API integration for voice input |
| `useEditor` | `src/lib/hooks/use-editor.ts` | Editor initialization and configuration |
| `useIsMobile` | `src/hooks/use-mobile.ts` | Responsive breakpoint detection |

---

## 14. Testing Infrastructure

### Test Configuration

- **Unit/Integration:** Vitest v4 with `happy-dom` environment
- **E2E:** Playwright v1.58
- **Setup:** `__tests__/setup.ts`
- **Coverage:** V8 provider, includes `src/lib/**`, `src/components/**`, `src/app/api/**`

### Test Scripts

| Command | Description |
|---------|-------------|
| `npm test` | Run all Vitest tests |
| `npm run test:watch` | Watch mode |
| `npm run test:coverage` | Coverage report |
| `npm run test:unit` | Unit tests only |
| `npm run test:integration` | Integration tests only |
| `npm run test:e2e` | Playwright E2E tests |
| `npm run test:type` | TypeScript type checking |
| `npm run test:all` | Vitest + type check |

### Error Boundaries

Three levels of error boundaries:
1. `src/app/error.tsx` -- Root level
2. `src/app/(app)/error.tsx` -- App group level
3. `src/app/(app)/documents/[documentId]/error.tsx` -- Document editor level

Each renders a Card with error message, optional digest ID, and "Try again" button.

# Documentor - Technical Specification

**Version:** 0.1.0
**Last Updated:** February 2026
**Status:** Implementation Complete (Phases 0-6), Testing Pending (Phase 7)

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture](#2-architecture)
3. [Tech Stack](#3-tech-stack)
4. [Database Schema](#4-database-schema)
5. [Authentication & Authorization](#5-authentication--authorization)
6. [API Reference](#6-api-reference)
7. [Generation Pipeline](#7-generation-pipeline)
8. [Validation System](#8-validation-system)
9. [Web Research Integration](#9-web-research-integration)
10. [Editor System](#10-editor-system)
11. [Export System](#11-export-system)
12. [State Management](#12-state-management)
13. [Background Job System](#13-background-job-system)
14. [Project Structure](#14-project-structure)
15. [Configuration & Environment](#15-configuration--environment)
16. [Key Design Patterns](#16-key-design-patterns)

---

## 1. System Overview

Documentor is a SaaS document assembly platform that generates long-form documents (reports, books, PRDs, research papers, legal documents) of any size, including 1000+ pages. It solves the fundamental problem of LLM context drift, hallucination, and inconsistency in long documents through a stateful assembly architecture.

### Core Innovation

The system treats the document as a **stateful object** (the Document State Object, or DSO) and the LLM as a **stateless function**. Each section is generated independently with a carefully assembled context pack, then validated against the DSO for consistency. This allows the system to maintain coherence across arbitrarily long documents.

### Key Capabilities

- **Stateful Generation**: Document State Object (DSO) tracks glossary, entities, cross-references, and style across all sections
- **7-Check Validation**: 6 deterministic code checks + 1 LLM continuity check per section
- **Live Web Research**: Tavily API integration with trusted source scoring for factual accuracy
- **Server-Side Pipeline**: Inngest step functions enable generation that continues even when the browser is closed
- **Fan-Out Architecture**: Chapters process in parallel, sections within chapters process serially
- **Resume Capability**: Failed jobs can be resumed from the exact point of failure

---

## 2. Architecture

### High-Level Architecture

```
Browser/Mobile
     │
     ├─ Next.js App Router (React Server Components + Client Components)
     │     ├─ (auth)/ - Login, Signup, Accept Invite
     │     └─ (app)/ - Dashboard, Documents, Editor, Settings, Help
     │
     ├─ API Routes (/api/v1/*)
     │     ├─ Documents CRUD
     │     ├─ Sections CRUD
     │     ├─ Facts CRUD
     │     ├─ Jobs (create, status, cancel)
     │     ├─ Sources (upload, manage)
     │     ├─ Templates CRUD
     │     ├─ Wizard (chat, outline)
     │     ├─ Research (web search)
     │     ├─ Export (MD, PDF, DOCX)
     │     └─ User Settings
     │
     ├─ Inngest (Background Job Engine)
     │     ├─ plan-document     - Planning step function
     │     ├─ generate-document - Fan-out orchestrator
     │     ├─ chapter-lane      - Per-chapter serial processing
     │     └─ review-document   - Cross-document review
     │
     ├─ Supabase
     │     ├─ Postgres (23 tables, RLS on all)
     │     ├─ Auth (email/password + OAuth SSO)
     │     └─ Storage (file uploads)
     │
     ├─ External Services
     │     ├─ Google Gemini 2.5 Flash stable (LLM)
     │     └─ Tavily API (web search)
     │
     └─ Client State (Zustand stores)
           ├─ document-store
           ├─ editor-store
           ├─ generation-store
           ├─ sidebar-store
           └─ creation-store
```

### Request Flow

1. **Client** makes API calls via typed `api-client.ts` utility
2. **API Routes** authenticate via Supabase session, enforce RLS
3. **Background Jobs** are triggered by sending Inngest events from API routes
4. **Inngest Functions** execute as checkpointed step functions with automatic retry
5. **Client Polling** via `useJobPolling` hook queries job status every 3-5 seconds
6. **Zustand Stores** provide reactive state to UI components

---

## 3. Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.1.6 |
| Runtime | React | 19.2.3 |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| UI Components | shadcn/ui (Radix primitives) | Latest |
| Editor | Tiptap v2 | 3.19.0 |
| State Management | Zustand | 5.0.11 |
| Database | Supabase (Postgres) | supabase-js 2.95.3 |
| Auth | Supabase Auth | via @supabase/ssr 0.8.0 |
| Background Jobs | Inngest | 3.51.0 |
| LLM | Google Gemini 2.5 Flash (stable: `gemini-2.5-flash`) | @google/generative-ai 0.24.1 |
| Web Search | Tavily API | via REST |
| Validation | Zod | 4.3.6 |
| Forms | React Hook Form | 7.71.1 |
| Theme | next-themes | 0.4.6 |
| Icons | Lucide React | 0.563.0 |
| Export - PDF | Puppeteer | 24.37.2 |
| Export - DOCX | docx | 9.5.1 |
| Export - Markdown | remark + unified | 15.0.1 / 11.0.5 |
| Testing | Vitest + Playwright | 4.0.18 / 1.58.2 |
| Command Palette | cmdk | 1.1.1 |
| Toast Notifications | Sonner | 2.0.7 |

---

## 4. Database Schema

### Overview

23 tables with Row Level Security (RLS) enabled on all tables. Multi-tenant architecture scoped by `org_id`. Auto-`updated_at` triggers on 12 tables. Auto-profile and organization creation on user signup.

### Entity Relationship Diagram

```
organizations (1) ──── (*) org_members (*) ──── (1) auth.users
     │                                              │
     ├──── (*) projects                              ├──── (1) profiles
     │          │                                    ├──── (*) user_settings
     │          └──── (*) documents                  ├──── (*) notifications
     │                     │                         └──── (1) dashboard_widget_configs
     │                     ├──── (*) document_sections
     │                     │          ├──── (*) section_versions
     │                     │          └──── self-ref (parent_section_id, chapter_id)
     │                     │
     │                     ├──── (*) document_facts
     │                     ├──── (1) document_state_objects
     │                     ├──── (*) source_documents ──── (*) source_chunks
     │                     ├──── (*) jobs ──── (*) job_steps
     │                     ├──── (0-1) document_locks
     │                     └──── (*) document_versions
     │
     ├──── (*) templates ──── (*) template_sections
     ├──── (*) trusted_sources
     ├──── (*) usage_logs
     └──── (*) invitations
```

### Table Details

#### organizations
Multi-tenant root entity. Every data row in the system belongs to an organization.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| name | text | Organization name |
| slug | text UNIQUE | URL-safe identifier |
| tier | text | 'free', 'pro', 'enterprise' |
| daily_token_limit | integer | Default 100,000 |
| settings | jsonb | Organization-level settings |
| created_at / updated_at | timestamptz | Auto-managed |

#### profiles
Extends Supabase auth.users. Auto-created on signup via database trigger.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK FK | References auth.users |
| display_name | text | User display name |
| avatar_url | text | Profile image URL |

#### org_members
Join table for users and organizations with role-based access.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| org_id | uuid FK | References organizations |
| user_id | uuid FK | References auth.users |
| role | text | 'owner', 'admin', 'editor', 'viewer' |

**Constraint:** UNIQUE(org_id, user_id)

#### user_settings
Per-user preferences and encrypted API keys, scoped to an organization.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| user_id | uuid FK | References auth.users |
| org_id | uuid FK | References organizations |
| gemini_api_key_encrypted | text | Encrypted Gemini API key |
| tavily_api_key_encrypted | text | Encrypted Tavily API key |
| theme | text | 'light', 'dark', 'system' |
| density | text | 'comfortable', 'compact' |
| preferences | jsonb | Additional user preferences |

**Constraint:** UNIQUE(user_id, org_id)

#### documents
Top-level document entity. Belongs to an organization and optionally a project.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| org_id | uuid FK | References organizations |
| project_id | uuid FK? | References projects |
| title | text | Document title |
| doc_type | text | Document type identifier |
| description | text? | Document description |
| global_prompt | text? | User's main prompt/instructions |
| template_id | uuid FK? | References templates |
| created_by | uuid FK | References auth.users |
| status | text | 'draft', 'generating', 'review', 'complete' |

#### document_sections
Hierarchical tree structure representing the document outline. Self-referencing for parent-child relationships.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| document_id | uuid FK | References documents |
| org_id | uuid FK | References organizations |
| parent_section_id | uuid FK? | Self-reference for hierarchy |
| chapter_id | uuid FK? | Self-reference to chapter (depth-0 section) |
| title | text | Section heading |
| depth | integer | Nesting depth (0 = chapter) |
| order_index | integer | Sort order within document |
| contract | jsonb | Section contract (purpose, required_terms, word bounds, tone, constraints) |
| skeleton | jsonb | Section skeleton (headings, bullet_points, key_topics) |
| active_version_id | uuid FK? | Currently displayed version |
| pending_version_id | uuid FK? | Version awaiting validation |
| runtime_status | text | 'planned', 'queued', 'running', 'drafted', 'validated', 'failed' |
| dependency_status | text? | Dependency resolution status |

#### section_versions
Immutable content ledger. Every edit (AI or manual) creates a new version row.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| section_id | uuid FK | References document_sections |
| document_id | uuid FK | References documents |
| org_id | uuid FK | References organizations |
| content | text | Markdown content |
| content_html | text | Rendered HTML content |
| edit_source | text | 'ai', 'manual', 'import' |
| job_step_id | uuid FK? | References job_steps |
| cited_source_chunk_ids | uuid[] | Referenced source chunks |
| cited_tokens | text[] | Referenced fact tokens |
| context_used | jsonb | Context pack metadata for this generation |
| superseded | boolean | Whether this version has been replaced |
| version_number | integer | Sequential version number |

#### document_state_objects (DSO)
The core continuity tracking structure. One per document, updated after each validated section.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| document_id | uuid FK UNIQUE | References documents |
| org_id | uuid FK | References organizations |
| glossary | jsonb | Term definitions: `{ "term": "definition", ... }` |
| entities | jsonb | Named entities: `{ "name": { type, properties, firstOccurrence } }` |
| cross_references | jsonb | Section-to-section references: `[{ fromSection, toSection, reference }]` |
| style_profile | jsonb | Running tone/style: `{ tone, formality, technicalLevel, voice }` |
| chapter_intent_cards | jsonb | Per-chapter context boundaries |

#### document_facts
Structured typed entities extracted from user input or AI planning.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| document_id | uuid FK | References documents |
| org_id | uuid FK | References organizations |
| key | text | Fact identifier |
| value | text | Fact value |
| data_type | text | 'text', 'number', 'date', etc. |
| confidence | real | 0.0 to 1.0, default 1.0 |
| expose_value_to_model | boolean | Whether the LLM can see the actual value |
| source | text? | Where this fact came from |

**Constraint:** UNIQUE(document_id, key)

#### jobs
Generation job tracking. Each generation run creates a job row.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| document_id | uuid FK | References documents |
| org_id | uuid FK | References organizations |
| kind | text | 'plan', 'generate', 'regenerate', 'review', 'extract_template' |
| status | text | 'pending', 'running', 'completed', 'failed', 'cancelled' |
| job_spec | jsonb | Frozen world state at job start |
| chapter_intent_cards | jsonb | Chapter-level context cards |
| progress | jsonb | `{ totalSections, completedSections, currentSection, chapters }` |
| started_at / completed_at | timestamptz | Timing |
| failure_reason | text? | Error message on failure |
| error_details | jsonb? | Detailed error information |
| created_by | uuid FK | References auth.users |

#### job_steps
Per-section completion log within a job.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Auto-generated |
| job_id | uuid FK | References jobs |
| section_id | uuid FK? | References document_sections |
| chapter_id | uuid FK? | References document_sections |
| attempt_number | integer | Retry count |
| status | text | 'pending', 'running', 'completed', 'failed' |
| prompt_tokens | integer | Tokens sent to LLM |
| completion_tokens | integer | Tokens received from LLM |
| model_id | text? | Model identifier used |
| output_compliance | jsonb | Validation results |

#### Other Tables

- **projects**: Container for grouping documents
- **source_documents**: Uploaded context files (PDFs, docs, text)
- **source_chunks**: Chunked text from source documents with content hashing
- **templates / template_sections**: Reusable document structure templates
- **document_versions**: Full document snapshots
- **document_locks**: Exclusive access control during generation
- **trusted_sources**: Curated + user-configurable source domains with reliability scores
- **notifications**: Activity feed entries
- **dashboard_widget_configs**: Per-user dashboard layout (JSONB widget array)
- **usage_logs**: Token consumption ledger per operation
- **invitations**: Organization invite tokens with expiration

### RLS Policies

All tables use Row Level Security. Access is scoped through a helper function:

```sql
CREATE FUNCTION get_user_org_ids() RETURNS SETOF uuid AS $$
  SELECT org_id FROM org_members WHERE user_id = auth.uid()
$$;
```

- **Organization-scoped tables** (documents, sections, facts, jobs, etc.): `org_id IN (SELECT get_user_org_ids())`
- **User-scoped tables** (notifications, dashboard configs): `user_id = auth.uid()`
- **Templates**: System templates visible to all; org templates scoped by org_id
- **Invitations**: Visible to org members or the invited email

### Database Triggers

- **updated_at**: Auto-set on 12 tables via `update_updated_at()` trigger function
- **handle_new_user()**: On `auth.users` INSERT, auto-creates profile, personal organization, org membership (owner), and default user settings

### RPC Functions

- **get_resume_point(document_id)**: Returns the first incomplete section (planned/queued/failed) for resume capability

### Indexes

15 indexes covering: org_members (user, org), documents (org, project, status), sections (document, order), versions (section), facts (document), jobs (document, status), job_steps (job), notifications (user+read), usage_logs (org+date), source_documents (document), source_chunks (source_document).

---

## 5. Authentication & Authorization

### Auth Provider
Supabase Auth with multiple providers:
- **Email/Password**: Standard signup/login
- **OAuth SSO**: Google, GitHub, Microsoft
- **OAuth Callback**: `/auth/callback/route.ts` handles provider redirects

### Session Management
- Sessions refreshed via Next.js middleware (`middleware.ts` at project root)
- Supabase SSR package (`@supabase/ssr`) manages cookies
- Three Supabase client variants:
  - **Client** (`lib/supabase/client.ts`): Browser-side, uses cookies
  - **Server** (`lib/supabase/server.ts`): Server components/API routes, reads cookies
  - **Admin** (`lib/supabase/admin.ts`): Service role key, bypasses RLS (used by Inngest functions)

### Route Protection
- Auth routes `(auth)/` are public
- App routes `(app)/` require authenticated session
- API routes check session and extract `user_id` + `org_id`
- Both `(auth)` and `(app)` layouts use `export const dynamic = 'force-dynamic'` to prevent SSG with Supabase env vars

### Role-Based Access
Four roles: `owner`, `admin`, `editor`, `viewer`

| Capability | Owner | Admin | Editor | Viewer |
|-----------|-------|-------|--------|--------|
| Manage org settings | Yes | Yes | No | No |
| Invite members | Yes | Yes | No | No |
| Create/edit documents | Yes | Yes | Yes | No |
| View documents | Yes | Yes | Yes | Yes |
| Delete documents | Yes | Yes | Own | No |
| Manage API keys | Own | Own | Own | Own |

---

## 6. API Reference

All API routes are under `/api/v1/`. Authentication is required for all endpoints (checked via Supabase session).

### Documents

| Method | Path | Description |
|--------|------|-------------|
| GET | `/documents` | List documents for current org |
| POST | `/documents` | Create a new document |
| GET | `/documents/[documentId]` | Get document with sections, facts, DSO |
| PATCH | `/documents/[documentId]` | Update document (title, description, status, global_prompt) |
| DELETE | `/documents/[documentId]` | Delete document |

### Sections

| Method | Path | Description |
|--------|------|-------------|
| GET | `/documents/[documentId]/sections` | List sections (ordered by order_index) |
| POST | `/documents/[documentId]/sections` | Create or batch-create sections |
| PUT | `/documents/[documentId]/sections` | Bulk reorder sections |
| GET | `/documents/[documentId]/sections/[sectionId]` | Get section with version history |
| PATCH | `/documents/[documentId]/sections/[sectionId]` | Update section (title, contract, content, etc.) |
| DELETE | `/documents/[documentId]/sections/[sectionId]` | Delete section |

### Facts

| Method | Path | Description |
|--------|------|-------------|
| GET | `/documents/[documentId]/facts` | List facts for document |
| POST | `/documents/[documentId]/facts` | Create or update fact (upsert on document_id + key) |
| PATCH | `/documents/[documentId]/facts` | Update existing fact |
| DELETE | `/documents/[documentId]/facts` | Delete fact by key |

### Jobs

| Method | Path | Description |
|--------|------|-------------|
| GET | `/jobs` | List jobs for current org |
| POST | `/jobs` | Create and trigger a new job (sends Inngest event) |
| GET | `/jobs/[jobId]` | Get job status + progress + steps |
| POST | `/jobs/[jobId]` | Cancel job (sets status to 'cancelled') |

**Job creation** triggers Inngest events based on `kind`:
- `plan` -> `document/plan.requested`
- `generate` -> `document/generate.requested`
- `regenerate` -> `document/generate.requested` (with resume)
- `review` -> `document/review.requested`

### Sources

| Method | Path | Description |
|--------|------|-------------|
| GET | `/sources` | List source documents |
| POST | `/sources` | Upload source document to Supabase Storage |
| DELETE | `/sources` | Delete source document + storage file |

### Templates

| Method | Path | Description |
|--------|------|-------------|
| GET | `/templates` | List templates (system + org) with sections |
| POST | `/templates` | Create custom template |

### AI

| Method | Path | Description |
|--------|------|-------------|
| POST | `/ai/inline` | Inline AI text editing. Accepts `{ selectedText, action, customInstruction }`. Actions: `rewrite`, `expand`, `shorten`, `fix_grammar`, `change_tone`, `custom`. Returns `{ suggested }` via Gemini `generateContent`. |

### Research

| Method | Path | Description |
|--------|------|-------------|
| POST | `/research` | Execute web search via Tavily with source scoring |

### Export

| Method | Path | Description |
|--------|------|-------------|
| POST | `/export` | Export document as Markdown, PDF, or DOCX |

**Export formats:**
- `markdown`: Compiles all sections to Markdown, returns as `text/markdown` download
- `pdf`: Renders sections as HTML, generates PDF via Puppeteer (A4, 40px margins), returns as `application/pdf` binary download
- `docx`: Generates Word document via `docx` library (title, headings, paragraphs), returns as `application/vnd.openxmlformats-officedocument.wordprocessingml.document` binary download

**Frontend handling** (`ExportDialog`): For PDF/DOCX, the dialog fetches the response as a blob and triggers a browser download. For Markdown, it uses the standard `api.post` JSON client.

### Wizard

| Method | Path | Description |
|--------|------|-------------|
| POST | `/wizard/chat` | Conversational wizard chat endpoint. Accepts `{ doc_type, messages, answered_questions }`. Uses Gemini `generateJSON` to extract answers from conversation, track Q&A progress, and suggest the next question. Returns `{ ai_message, extracted_answers, next_question, progress, all_required_answered }`. Passes `usage` context (org_id, user_id, operation) so all Gemini calls are logged to `usage_logs`. |
| POST | `/wizard/outline` | Generate outline from wizard answers. Accepts `{ doc_type, answers, template_id, global_prompt }`. Fetches template sections, calls Gemini to produce `{ title, outline (sections with contracts), facts }`. Also passes `usage` context for usage logging. |

### User Settings

| Method | Path | Description |
|--------|------|-------------|
| GET | `/users/settings` | Get current user settings |
| PATCH | `/users/settings` | Update settings (theme, density, API keys, preferences) |

### Inngest

| Method | Path | Description |
|--------|------|-------------|
| GET/POST/PUT | `/inngest` | Inngest serve handler (framework integration) |

---

## 7. Generation Pipeline

### Overview

The generation pipeline is the core of Documentor. It runs entirely server-side using Inngest step functions, allowing generation to continue even when the user's browser is closed. Every step is checkpointed -- if any step fails, only that step retries.

### Pipeline Stages

#### Stage 1: Planning (`plan-document` Inngest function)

**Trigger:** `document/plan.requested` event

**Steps:**
1. `acquire-lock` - Insert exclusive document_lock
2. `create-job` - Create job row (kind='plan', status='running')
3. `compile-job-spec` - Freeze current facts, sources, settings into job_spec JSONB
4. `generate-plan` - Call Gemini with user prompt + source summaries + template structure
   - Returns: extracted facts, outline (sections array), chapter intent cards
5. `persist-plan` - Upsert document_facts, insert document_sections, create/update DSO
6. `complete-job` - Set job status='completed', release lock, set document status='draft'
7. `plan-completed` event - Notify UI

**Output:** Facts table populated, sections tree created with contracts, DSO initialized with chapter intent cards.

#### Stage 2: Generation (`generate-document` Inngest function)

**Trigger:** `document/generate.requested` event

**Steps:**
1. `acquire-lock` - Acquire exclusive document lock
2. `compile-job-spec` - Freeze facts, sources, settings; set job status='running'
3. `group-chapters` - Group sections by chapter (depth-0 = chapter); initialize progress tracking
4. **Fan-out** - Invoke `chapter-lane` function for each chapter in parallel
5. `cross-document-review` - Full document review after all chapters complete
6. `release-lock` - Release lock, set job status='completed', document status='review'
7. `generation-completed` event - Notify UI

#### Stage 3: Chapter Lane (`chapter-lane` Inngest function)

**Trigger:** `document/chapter.process` event

Processes sections **serially** within a chapter. For each section:

1. `check-cancel` - Verify job hasn't been cancelled
2. `research-section` - Formulate search queries from section contract, call Tavily, score reliability
3. `draft-section` - Assemble context pack, call Gemini, create section_version + job_step
4. `validate-section` - Run 6 deterministic checks
5. `continuity-check` - LLM continuity validation against DSO
6. `update-dso` - Update DSO, set section status, update job progress

#### Stage 4: Cross-Document Review (`review-document` Inngest function)

**Trigger:** `document/review.requested` event

**Steps:**
1. `compile-document` - Fetch all sections with active version content
2. `fetch-context` - Get DSO (glossary, entities) and facts
3. `cross-document-review` - Call `generateJSON<ReviewResult>` with the full document text, facts, glossary, and entities. The prompt instructs Gemini to check for contradictions between sections, incorrect facts, inconsistent glossary usage, missing content, and logical flow issues. Usage is tracked via `{ org_id, user_id, operation: 'cross_doc_review', job_id }`.
4. `store-results` - Save ReviewFixPlan to job progress, create notification

**Output:** `ReviewResult` containing `{ fixes: Array<{ sectionId, instruction, reason, priority }>, summary: string }` -- targeted fix instructions per section.

### Context Pack Assembly

Every section draft receives a carefully assembled context pack with 5 layers:

```typescript
interface ContextPack {
  global: {
    facts: Array<{ key, value, data_type }>;  // Model Facts Bundle
    glossary: Record<string, string>;          // DSO glossary
    globalPrompt: string;                      // User's main instruction
  };
  chapter: {
    intentCard: {                              // Chapter-level context
      chapterId, title, purpose, themes, keyPoints
    };
  };
  local: {
    sectionTitle: string;
    contract: SectionContract;                 // Purpose, terms, word bounds, tone
    skeleton: SectionSkeleton | null;          // Headings, bullet points, topics
    previousSections: Array<{ title, content }>; // Last 2 sections in chapter
  };
  research: {
    queries: string[];                         // Search queries used
    results: ResearchResult[];                 // Tavily results with scores
  };
  dso: {
    glossary: Record<string, string>;          // Running glossary
    entities: EntityMap;                       // Named entities + properties
    crossRefs: CrossRef[];                     // Section-to-section references
    styleFingerprint: StyleProfile;            // Tone, formality, voice
  };
}
```

### Token Management

The `token-counter.ts` module estimates token counts and implements a 5-phase trimming strategy when context exceeds the model's limit:
1. Trim research results (least relevant first)
2. Trim previous section content (oldest first)
3. Truncate entity properties
4. Reduce glossary to most relevant terms
5. Summarize remaining context

### Resume Capability

When a generation job fails or is interrupted:
1. The `get_resume_point()` RPC returns the first incomplete section
2. A new `regenerate` job can be created that picks up from that section
3. All previously completed sections and their versions are preserved
4. The `resume.ts` module handles re-initialization of job state from the last checkpoint

---

## 8. Validation System

### 3-Level Validation Architecture

#### Level 1: Per-Section Deterministic Checks (6 checks)

Run as code (no LLM cost, instant):

1. **Negative Constraints** (`checkNegativeConstraints`)
   - Scans for refusal patterns: "I cannot", "As an AI", "[insert...]", "[TODO]", "lorem ipsum"
   - Severity: error

2. **Reserved Token Integrity** (`checkReservedTokens`)
   - Validates `{{FACT:key}}` tokens resolve to valid fact keys
   - Severity: warning

3. **Citation Integrity** (`checkCitationIntegrity`)
   - Validates `[UUID:index]` citation patterns map to valid source chunks
   - Severity: warning

4. **Required Terms Coverage** (`checkRequiredTerms`)
   - Verifies all terms from section contract's `required_terms` appear in content
   - Case-insensitive matching
   - Severity: warning

5. **Fact Integrity** (`checkFactIntegrity`)
   - Ensures hidden facts (`expose_value_to_model = false`) are not leaked in content
   - Checks that the actual value string doesn't appear in the output
   - Severity: error

6. **Word Count** (`checkWordCount`)
   - Validates content is within `min_words` / `max_words` bounds from section contract
   - Severity: warning

#### Level 2: Per-Section LLM Continuity Check (7th check)

Uses Gemini to evaluate the section against the Document State Object:

- **Input:** Section content + DSO (glossary, entities, cross-refs, style profile) + facts + research summary
- **System prompt:** `CONTINUITY_SYSTEM_PROMPT` from prompts registry
- **Output format:** Structured JSON via `generateJSON()` with `responseMimeType: 'application/json'`
- **Response schema:**
  ```typescript
  {
    passed: boolean;
    issues: Array<{
      type: 'contradiction' | 'forgotten_context' | 'terminology_drift' | 'tone_shift' | 'factual_error';
      severity: 'error' | 'warning';
      description: string;
      suggestion: string;
    }>;
    newEntities: Record<string, { type, properties }>;
    newGlossaryTerms: Record<string, string>;
    styleNotes: string;
  }
  ```

**On pass:** DSO is updated with new entities, glossary terms, and style notes. Pending version promoted to active.
**On fail (error severity):** Section marked as 'failed', Inngest retries the step.

#### Level 3: Cross-Document Review

After all sections complete, the full document is compiled and reviewed:
- Checks for cross-chapter contradictions
- Identifies redundancy between sections
- Detects overall tone drift
- Produces a `ReviewFixPlan` with targeted `RegenOp` instructions

### Validation Result Types

```typescript
interface ValidationResult {
  passed: boolean;           // True if no error-severity checks failed
  checks: ValidationCheck[]; // All 7 check results
  continuityResult?: ContinuityCheckResult;
}

interface ValidationCheck {
  name: string;      // Check identifier
  passed: boolean;   // Individual pass/fail
  severity: 'error' | 'warning' | 'info';
  message: string;   // Human-readable result
  details?: unknown; // Check-specific details
}
```

---

## 9. Web Research Integration

### Flow

1. **Query Formulation** (`formulateSearchQueries`)
   - Primary query: `{sectionTitle}: {purpose}` from section contract
   - Additional queries: Section title + chunks of required terms (max 2 extra queries)

2. **Tavily API Search** (`searchTavily`)
   - Calls Tavily REST API with configurable `maxResults` (default: 10, fetches 2x then filters)
   - Optional domain filtering via `includeDomains` (from trusted_sources table)
   - Returns: `{ url, title, content, score }` per result

3. **Source Scoring** (`scoreSources`)
   - Checks domains against `trusted_sources` table
   - System sources (`.gov`, `arxiv.org`, `scholar.google.com`, etc.) have pre-set scores
   - User-configured sources use their `reliability_score`
   - Unknown domains: heuristic scoring based on domain characteristics
   - Returns: `Map<domain, { reliability: number }>`

4. **Result Ranking**
   - Combined score: `relevance * 0.6 + reliability * 0.4`
   - Top N results returned (default 5)

5. **Research Synthesis** (`synthesizer.ts`)
   - Formats research results into context-pack-ready text
   - Includes source attribution and reliability indicators

### Trusted Sources

Stored in `trusted_sources` table:

| Field | Description |
|-------|-------------|
| domain | Website domain (e.g., "arxiv.org") |
| category | Source category (e.g., "academic", "government") |
| name | Human-readable name |
| reliability_score | 0.0 to 1.0 |
| is_system | Whether this is a system default |

**System defaults** (seeded): Government (.gov), academic (arxiv.org, scholar.google.com), news (reuters.com, apnews.com), official documentation sites.

**User customizable**: Add/remove domains in Settings > Trusted Sources.

---

## 10. Editor System

### Tiptap v2 Configuration

The editor uses Tiptap v2 with the following extensions:

| Extension | Purpose |
|-----------|---------|
| StarterKit | Base editing (bold, italic, headings, lists, code, blockquote, etc.) |
| Placeholder | Shows hint text in empty blocks |
| Typography | Smart quotes, dashes, ellipsis |
| Link | Clickable links with URL editing |
| Image | Image insertion and display |
| Table / TableRow / TableHeader / TableCell | Full table support |
| TaskList / TaskItem | Checkbox task lists |
| TextAlign | Left, center, right, justify alignment |
| TextStyle / Color | Text color customization |
| Highlight | Text background highlighting |
| Underline | Underline formatting |
| CodeBlockLowlight | Syntax-highlighted code blocks (via lowlight) |

### Slash Commands

11 commands available via `/` trigger in the editor:

| Command | Description |
|---------|-------------|
| /heading1 - /heading3 | Insert heading levels |
| /bulletlist | Unordered list |
| /numberedlist | Ordered list |
| /tasklist | Checkbox list |
| /blockquote | Block quote |
| /codeblock | Code block with syntax highlighting |
| /table | 3x3 table |
| /image | Image from URL |
| /divider | Horizontal rule |

### Inline AI Bar

Select text in the editor to trigger a floating AI toolbar:

1. User selects text
2. Floating bar appears with action options (improve, expand, simplify, custom)
3. User provides instruction
4. API call to `/ai/inline` with `{ selectedText, action, customInstruction }`
5. Returns `{ suggested }` result via Gemini `generateContent`
6. User can accept or reject the suggestion

### Side-by-Side Comparison

For AI suggestions and version comparisons:
- Left panel: Original content (read-only)
- Right panel: Suggested content (read-only)
- Accept/Reject buttons
- Labels configurable (e.g., "Original"/"Suggested" or "v1"/"v2")

### Editor State (Zustand)

```typescript
interface EditorState {
  activeSection: string | null;     // Currently active section ID
  showAIBar: boolean;               // Whether inline AI bar is visible
  aiBarPosition: { top, left };     // AI bar screen position
  selectedText: string;             // Currently selected text
  isEditable: boolean;              // Whether editor is in edit mode
  showSideBySide: boolean;          // Side-by-side comparison mode
}
```

---

## 11. Export System

### Markdown Export

Compiles all sections into a single Markdown file:
1. Fetches all sections ordered by `order_index`
2. Fetches active version content for each section
3. Resolves `{{FACT:key}}` tokens to actual fact values
4. Concatenates with appropriate heading levels based on section depth
5. Returns as downloadable `.md` file

### PDF Export

Implemented directly in the export API route (`/api/v1/export/route.ts`) using Puppeteer:

1. Builds HTML from document sections with:
   - Document title as `<h1>`
   - Section headings at appropriate depth levels (`<h2>` - `<h6>`)
   - Body text as `<p>` elements with `<br>` for line breaks
   - Clean styling: system sans-serif font, comfortable line height, max-width container
   - HTML entity escaping for security (`escapeHtml` helper)
2. Launches headless Chromium via Puppeteer (`--no-sandbox`)
3. Sets page content and waits for `networkidle0`
4. Generates PDF with A4 format, 40px margins, background printing enabled
5. Returns PDF buffer with `Content-Type: application/pdf` and `Content-Disposition: attachment`
6. Browser is always closed via `finally` block

### DOCX Export

Implemented directly in the export API route using the `docx` npm library:

1. Creates a `Document` with a single section containing:
   - Title paragraph (`HeadingLevel.TITLE`)
   - Optional description paragraph (italicized `TextRun`)
   - Section headings mapped to `HeadingLevel.HEADING_1` through `HEADING_3` based on depth
   - Body text split by newlines into individual `Paragraph` objects with `TextRun` children
2. Generates binary via `Packer.toBuffer()`
3. Returns buffer with `Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document`

---

## 12. State Management

### Zustand Stores

Five client-side stores manage application state:

#### document-store
```typescript
{
  currentDocument: Document | null;
  sections: DocumentSection[];
  facts: DocumentFact[];
  dso: DocumentStateObject | null;
  isLoading: boolean;
  error: string | null;
  // Actions: setDocument, setSections, setFacts, setDSO, setLoading, setError
}
```

#### editor-store
```typescript
{
  activeSection: string | null;
  showAIBar: boolean;
  aiBarPosition: { top: number; left: number };
  selectedText: string;
  isEditable: boolean;
  showSideBySide: boolean;
  // Actions: setActiveSection, showAI, hideAI, setEditable, toggleSideBySide
}
```

#### generation-store
```typescript
{
  activeJob: Job | null;
  jobProgress: JobProgress | null;
  sectionStatuses: Map<string, SectionRuntimeStatus>;
  // Actions: setActiveJob, updateProgress, updateSectionStatus, reset
}
```

#### sidebar-store
```typescript
{
  isOpen: boolean;
  activePanel: string | null;
  // Actions: toggle, open, close, setActivePanel
}
```

#### creation-store
```typescript
{
  phase: 1 | 2 | 3;
  docType: string | null;
  templateId: string | null;
  answers: Record<string, string>;

  // Conversational Wizard state (Phase 2)
  wizardMode: 'conversation' | 'form';        // Default: 'conversation'
  conversationHistory: ChatMessage[];          // Full chat history with AI interviewer
  answeredQuestions: Record<string, string>;    // Questions answered so far (key → answer)
  allRequiredAnswered: boolean;                // Whether all required Q&A questions have been answered
  outlineGenerated: boolean;                   // Whether the outline has been generated from wizard answers

  // Actions: setPhase, setDocType, setTemplateId, setAnswer, reset,
  //          setWizardMode, addMessage, setAnsweredQuestions,
  //          setAllRequiredAnswered, setOutlineGenerated, clearConversation, setQAAnswers
}
```

**Conversational Wizard (Phase 2):** Phase 2 now supports two modes — **Conversation** (default) and **Form**. In Conversation mode, a Gemini-powered AI interviewer asks questions one at a time in a chat interface, extracting structured answers and tracking progress toward answering all required questions. The Form mode retains the original guided Q&A experience.

### Custom Hooks

| Hook | Purpose |
|------|---------|
| `useDocument(documentId)` | Fetches and manages document data, provides CRUD operations |
| `useGeneration(documentId)` | Manages generation lifecycle (start, cancel, progress) |
| `useEditorActions(documentId)` | Editor operations (AI edit via `/ai/inline`, save section) |
| `useJobPolling(jobId)` | Polls job status every 3-5 seconds, updates generation store |
| `useSpeechToText()` | Wraps the browser Web Speech API for voice input. Returns `{ isSupported, isListening, transcript, start, stop, clearTranscript }`. Uses `useState` for SSR-safe `isSupported` detection and `useRef` for `finalTranscript` so `clearTranscript` can reset mid-session. `recognition.start()` is wrapped in try/catch. |

---

## 13. Background Job System

### Inngest Configuration

- **Client:** Initialized in `src/inngest/client.ts`
- **Middleware:** `src/inngest/middleware.ts` provides a Supabase admin client middleware and a logging middleware that uses the structured `logger` from `@/lib/utils/logger` (not `console.log`)
- **Serve Route:** `src/app/api/v1/inngest/route.ts` (GET, POST, PUT handlers)
- **Concurrency Controls:**
  - `generate-document`: 3 concurrent functions
  - `chapter-lane`: 10 concurrent functions
  - `plan-document`: 5 concurrent functions

### Registered Functions

| Function | Event | Description |
|----------|-------|-------------|
| `plan-document` | `document/plan.requested` | Planning phase |
| `generate-document` | `document/generate.requested` | Generation orchestrator |
| `chapter-lane` | `document/chapter.process` | Per-chapter processor |
| `review-document` | `document/review.requested` | Cross-document review |

### Events Emitted

| Event | When |
|-------|------|
| `document/plan.completed` | Planning finishes successfully |
| `document/generation.completed` | All chapters + review complete |

### Job Lifecycle

```
pending -> running -> completed
                   -> failed (retryable)
                   -> cancelled (user-initiated)
```

### Cancellation

1. User clicks Cancel in `job-status-panel.tsx`, which calls `POST /jobs/[jobId]` with `{ action: 'cancel' }`, shows a loading state on the button, and resets the generation store on success
2. Job status set to 'cancelled' in database
3. Each chapter lane checks `jobs.status` at every step boundary
4. On detection of cancellation, the lane breaks out of its loop
5. Already-completed sections are preserved

### Locking

The `document_locks` table provides exclusive access:
- One lock per document (UNIQUE constraint)
- Lock includes job_id and heartbeat timestamp
- Acquired at generation start, released on completion/failure
- Stale locks are cleaned up before new lock acquisition

---

## 14. Project Structure

```
documentor/
├── docs/                           # Documentation
├── middleware.ts                    # Auth session refresh + route protection
├── supabase/
│   └── migrations/
│       └── 00001_initial_schema.sql  # All 23 tables + RLS + triggers + indexes
│
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root: ThemeProvider, fonts, providers
│   │   ├── globals.css             # Tailwind + CSS variables
│   │   │
│   │   ├── (auth)/                 # Public auth routes
│   │   │   ├── layout.tsx          # Auth layout (force-dynamic)
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── accept-invite/page.tsx
│   │   │
│   │   ├── auth/callback/route.ts  # OAuth callback handler
│   │   │
│   │   ├── (app)/                  # Authenticated app routes
│   │   │   ├── layout.tsx          # App shell: TopNav + Sidebar (force-dynamic)
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── documents/
│   │   │   │   ├── page.tsx              # Documents list (search, filter, status badges, delete)
│   │   │   │   ├── new/
│   │   │   │   │   ├── phase-1/page.tsx  # Type + Template selection
│   │   │   │   │   ├── phase-2/page.tsx  # Guided Q&A / Conversational Wizard
│   │   │   │   │   └── phase-3/page.tsx  # Review + Generate
│   │   │   │   └── [documentId]/page.tsx # Editor
│   │   │   ├── projects/
│   │   │   │   ├── page.tsx              # Projects list
│   │   │   │   └── [projectId]/page.tsx  # Project detail (documents list, delete, new doc)
│   │   │   ├── templates/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   └── help/page.tsx
│   │   │
│   │   └── api/v1/                 # 17 API route files
│   │       ├── inngest/route.ts
│   │       ├── ai/inline/route.ts
│   │       ├── documents/route.ts
│   │       ├── documents/[documentId]/route.ts
│   │       ├── documents/[documentId]/sections/route.ts
│   │       ├── documents/[documentId]/sections/[sectionId]/route.ts
│   │       ├── documents/[documentId]/facts/route.ts
│   │       ├── jobs/route.ts
│   │       ├── jobs/[jobId]/route.ts
│   │       ├── sources/route.ts
│   │       ├── wizard/chat/route.ts       # Conversational wizard chat
│   │       ├── wizard/outline/route.ts    # Outline generation from wizard answers
│   │       ├── research/route.ts
│   │       ├── export/route.ts
│   │       ├── templates/route.ts
│   │       ├── users/settings/route.ts
│   │       └── projects/route.ts
│   │
│   ├── components/
│   │   ├── ui/                     # 25+ shadcn primitives
│   │   ├── layout/                 # TopNav, LeftSidebar (includes Documents link at /documents),
│   │   │                           # AppShell, Breadcrumbs (hrefOverrides: /documents/new → /documents/new/phase-1)
│   │   ├── dashboard/              # Widget grid + 6 widget components
│   │   ├── documents/creation/     # TypeSelector, TemplatePicker, GuidedQA,
│   │   │                           # ContextDrawer, ReviewFacts, ReviewOutline,
│   │   │                           # conversation-wizard.tsx, speech-button.tsx
│   │   ├── editor/                 # DocumentEditor, Toolbar, InlineAIBar,
│   │   │                           # SideBySide, SlashCommands
│   │   ├── validation/             # ValidationSidebar, ValidationReport,
│   │   │                           # InlineAnnotations
│   │   ├── research/               # ResearchPanel, TrustedSourcesConfig
│   │   ├── export/                 # ExportDialog
│   │   ├── settings/               # ApiKeysForm, AppearanceSettings, OrgMembers
│   │   ├── help/                   # HelpDialog
│   │   └── shared/                 # Loading, EmptyState, ErrorBoundary, Dropzone
│   │
│   ├── inngest/
│   │   ├── client.ts               # Inngest client initialization
│   │   └── functions/
│   │       ├── plan-document.ts
│   │       ├── generate-document.ts
│   │       ├── chapter-lane.ts
│   │       └── review-document.ts
│   │
│   ├── lib/
│   │   ├── supabase/               # client.ts, server.ts, admin.ts, database.types.ts
│   │   ├── ai/                     # gemini.ts, prompts/*, context-pack.ts, token-counter.ts
│   │   │                           # prompts/wizard.ts (buildWizardSystemPrompt, getWizardOpeningMessage,
│   │   │                           #   getFirstQuestion, buildTemplateSuggestionPrompt, buildOutlinePrompt)
│   │   ├── generation/             # planner.ts, drafter.ts, validator.ts, reviewer.ts,
│   │   │                           # state-machine.ts, job-manager.ts, resume.ts
│   │   ├── research/               # tavily.ts, web-search.ts, source-scorer.ts, synthesizer.ts
│   │   ├── export/                 # markdown.ts, pdf.ts, docx.ts
│   │   ├── validation/             # checks.ts, continuity-checker.ts
│   │   ├── schemas/                # Zod schemas for all data models
│   │   ├── hooks/                  # use-document, use-generation, use-editor, use-job-polling,
│   │   │                           # use-speech-to-text
│   │   ├── stores/                 # 5 Zustand stores
│   │   ├── utils/                  # api-client, tree-utils, formatting, cn
│   │   └── constants/              # doc-types, question-banks, default-templates, trusted-sources
│   │
│   └── types/                      # database.ts, editor.ts, generation.ts, api.ts,
│                                   # speech-recognition.d.ts
│
└── __tests__/                      # unit/, integration/, e2e/ (Phase 7)
```

**File count:** ~165 TypeScript files across 33 routes.

---

## 15. Configuration & Environment

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous key (client-side) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-side, bypasses RLS) |
| `GEMINI_API_KEY` | No* | Default Gemini API key (users can provide their own) |
| `TAVILY_API_KEY` | No* | Default Tavily API key (users can provide their own) |
| `INNGEST_EVENT_KEY` | No | Inngest event key (production) |
| `INNGEST_SIGNING_KEY` | No | Inngest signing key (production) |

*Users configure their own API keys via Settings; environment variables serve as defaults.

### Next.js Configuration

- App Router with TypeScript
- Tailwind CSS v4 (PostCSS plugin)
- Server-side rendering with `force-dynamic` on auth/app layouts
- API routes under `/api/v1/`

### Theme Configuration

Three modes via `next-themes`:
- **Light** (default)
- **Dark**
- **System** (auto-detect)

Color palette: Black/grey primary, blue accents. No purple.

### System Limits (`lib/constants/limits.ts`)

| Limit | Value |
|-------|-------|
| Max file upload size | 50 MB |
| Max files per document | 20 |
| Max sections per document | 500 |
| Max facts per document | 200 |
| Max URL sources per document | 50 |
| Max custom notes per document | 100 |
| Max document title length | 200 characters |
| Min section words | 50 |
| Max section words | 10,000 |
| Max context tokens (LLM) | 128,000 |
| Max output tokens per call | 8,192 |
| Job max retries | 3 |
| Job poll interval | 3,000 ms |
| Lock heartbeat interval | 30,000 ms |
| Lock timeout | 120,000 ms |
| Source short ID length | 6 characters |

#### Token Budgets by Tier

| Tier | Daily Token Limit |
|------|------------------|
| Free | 100,000 |
| Pro | 1,000,000 |
| Enterprise | 10,000,000 |

### Default Templates (`lib/constants/default-templates.ts`)

Five built-in templates with pre-configured outlines:

1. **Standard Business Report** (12 sections) - Executive Summary, Introduction, Market Analysis (with Market Overview and Competitive Landscape subsections), Financial Overview (with Revenue Analysis and Cost Structure subsections), Strategic Recommendations, Risk Assessment, Conclusion, Appendix
2. **Standard PRD** (12 sections) - Overview, Problem Statement, Goals & Success Metrics, User Personas, User Stories & Use Cases, Functional Requirements, Non-Functional Requirements, Technical Approach, Design & UX, Scope & Limitations, Timeline & Milestones, Risks & Mitigations
3. **Non-Fiction Book** (12 sections) - Preface, Introduction, 7 Chapters (Foundation through Future Directions), Conclusion, Acknowledgments, Bibliography. Word limits: 2,000-6,000 per chapter
4. **Legal Contract** (11 sections) - Recitals, Definitions, Scope, Rights and Obligations, Payment Terms, Term and Termination, Confidentiality, Liability, Dispute Resolution, General Provisions, Signatures
5. **Academic Research Paper** (9 sections) - Abstract (150-350 words), Introduction, Literature Review, Methodology, Results, Discussion, Conclusion, References, Appendices

Each template section includes a contract with: purpose description, optional required terms, and min/max word bounds.

---

## 16. Key Design Patterns

### Supabase JSONB Handling

Due to TypeScript type inference limitations with Supabase JSONB columns:

**Writes:** Always serialize to break TypeScript's `Json` type constraint:
```typescript
await supabase.from('table').update({
  jsonb_column: JSON.parse(JSON.stringify(typedObject))
});
```

**Reads:** Cast through `unknown` to the target type:
```typescript
const typed = row.jsonb_column as unknown as TargetType;
```

### Error Handling Pattern

API routes follow a consistent pattern:
```typescript
try {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // ... business logic
} catch (error) {
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
```

### Typed API Client

The `api-client.ts` utility provides typed HTTP methods:
```typescript
const { data, error } = await api.get<ResponseType>('/endpoint');
const { data, error } = await api.post<ResponseType>('/endpoint', body);
const { data, error } = await api.patch<ResponseType>('/endpoint', body);
```

**401 Auto-Redirect:** The API client automatically detects 401 responses and redirects the browser to `/login?redirectTo=<currentPath>`, so expired sessions surface immediately without silent failures. All requests explicitly set `credentials: 'same-origin'`.

### Zod v4 Compatibility

Zod v4 requires explicit key types for `z.record()`:
```typescript
z.record(z.string(), z.unknown())  // Correct
z.record(z.unknown())              // Zod v3 only
```

### Suspense Boundaries

Next.js 16+ requires Suspense boundaries around components using `useSearchParams()`:
```typescript
function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />  {/* useSearchParams() called here */}
    </Suspense>
  );
}
```

### Section Version Immutability

Content is never updated in place. Every edit creates a new `section_versions` row. The `active_version_id` pointer on `document_sections` is updated to point to the latest approved version. This provides full version history and rollback capability.

### Document Lock Protocol

1. Delete any stale locks for the document
2. Insert new lock with job_id and heartbeat
3. On each step, verify lock is still held
4. Release lock on completion, failure, or cancellation
5. UNIQUE constraint on document_id prevents concurrent generation

---

*End of Technical Specification*

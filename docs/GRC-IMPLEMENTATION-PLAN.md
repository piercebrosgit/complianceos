# GRC in a Box — Complete Implementation Plan

> **Purpose**: Permanent reference document for the full GRC-in-a-Box implementation.
> **Status**: Plan only — no code changes.

---

## Context

Transform the existing Documentor platform into a full GRC-in-a-Box solution. The current app has strong foundations (policy lifecycle, review workflow, audit trail, change monitoring data model, TipTap editor, 8 compliance frameworks) but needs contract management, questionnaires, vendor assessments, regulation knowledgebases, process tracking, and AI-powered policy generation.

**What already exists and is STRONG** (do not rebuild):
- Policy lifecycle: 6-state (draft→in_review→approved→published→needs_update→retired)
- Policy wizard: 6-phase creation
- Review workflow: submit→approve→publish with comments
- Audit trail: full org-scoped audit_log table + API
- Change monitoring: change_sources, change_events, change_impacts tables + full API (scan is a stub)
- Document editor: TipTap with 20 extensions, dockview panels, AI inline assist
- Export: markdown/HTML/text client-side; DOCX/PDF server-side
- Import: .md and .txt only
- Section-level version control: fully working
- 8 compliance frameworks (ISO 27001, SOC 2, GDPR, HIPAA, PCI DSS, NIST CSF, CCPA, FedRAMP)
- Dashboard: 10 widgets including policy health, upcoming reviews, recent changes
- Notification system: 11 types, in-app delivery, preferences

**External integrations** (Atlassian, Google, M365): **Deferred** — focus on core GRC first.

---

## Phase Overview

| Phase | Name | Files | Dependencies |
|-------|------|-------|-------------|
| 1 | DMS Overhaul + DOCX Import | ~18 | None |
| 2 | Contract Management + Redlining | ~22 | Phase 1 |
| 3 | Regulation & Standards Knowledgebases + Live Scanning | ~30 | Phase 1 |
| 4 | Compliance Engine + Control-Level Scoring | ~24 | Phase 3 |
| 5 | Security Questionnaire Wizard + GRC Process Tracking | ~30 | Phase 1 |
| 6 | Vendor Assessment + Risk Register | ~28 | Phase 2, 3 |
| 7 | AI Policy Content Generation + Collaboration | ~16 | Phase 1 |

Phases 2, 3, 5, 7 can run in parallel after Phase 1. Phase 4 requires 3. Phase 6 requires 2+3.

---

## Phase 1: Document Management System Overhaul + DOCX Import

### Problem
Documents are flat with 6 generic types and no folder hierarchy. No DOCX import. `document_versions` table exists but is unused. No concept of "published" vs "draft" at the document level.

### Database Migration: `00004_dms_overhaul.sql`

```sql
-- 1. Document folders (self-referencing tree)
CREATE TABLE document_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  parent_folder_id uuid REFERENCES document_folders(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('policy','contract','audit_report','questionnaire','vendor_assessment','general')),
  description text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(org_id, parent_folder_id, name)
);

-- 2. Add columns to documents
ALTER TABLE documents
  ADD COLUMN category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('policy','contract','audit_report','questionnaire','vendor_assessment','general')),
  ADD COLUMN sub_category text,
  ADD COLUMN folder_id uuid REFERENCES document_folders(id) ON DELETE SET NULL,
  ADD COLUMN sensitivity text DEFAULT 'internal'
    CHECK (sensitivity IN ('public','internal','confidential','restricted')),
  ADD COLUMN retention_date date,
  ADD COLUMN reference_id text; -- e.g. "POL-SEC-001"

-- 3. Activate document_versions with status
ALTER TABLE document_versions
  ADD COLUMN status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','published','active','archived')),
  ADD COLUMN published_by uuid REFERENCES auth.users(id),
  ADD COLUMN published_at timestamptz,
  ADD COLUMN notes text;

-- 4. Indexes
CREATE INDEX idx_documents_category ON documents(org_id, category);
CREATE INDEX idx_documents_folder ON documents(folder_id);
CREATE INDEX idx_document_folders_parent ON document_folders(org_id, parent_folder_id);
CREATE INDEX idx_document_versions_status ON document_versions(document_id, status);

-- 5. RLS for document_folders
ALTER TABLE document_folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members can view folders" ON document_folders
  FOR SELECT USING (org_id IN (SELECT get_user_org_ids()));
CREATE POLICY "Org members can create folders" ON document_folders
  FOR INSERT WITH CHECK (org_id IN (SELECT get_user_org_ids()));
CREATE POLICY "Org members can update folders" ON document_folders
  FOR UPDATE USING (org_id IN (SELECT get_user_org_ids()));
CREATE POLICY "Admins can delete folders" ON document_folders
  FOR DELETE USING (org_id IN (SELECT get_user_org_ids())
    AND EXISTS (SELECT 1 FROM org_members WHERE org_id = document_folders.org_id
      AND user_id = auth.uid() AND role IN ('owner','admin')));

-- 6. Trigger
CREATE TRIGGER update_document_folders_updated_at
  BEFORE UPDATE ON document_folders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### TypeScript Types

```typescript
// src/types/folder.ts
export type DocumentCategory = 'policy' | 'contract' | 'audit_report' | 'questionnaire' | 'vendor_assessment' | 'general';
export type DocumentSensitivity = 'public' | 'internal' | 'confidential' | 'restricted';
export type DocumentVersionStatus = 'draft' | 'published' | 'active' | 'archived';

export interface DocumentFolder {
  id: string;
  org_id: string;
  parent_folder_id: string | null;
  name: string;
  category: DocumentCategory;
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// Sub-category presets per category
export const SUB_CATEGORIES: Record<DocumentCategory, string[]> = {
  policy: ['IT', 'Security', 'HR', 'Legal', 'Privacy', 'General'],
  contract: ['Client', 'Third-party', 'Employee', 'Contractor', 'Other'],
  audit_report: ['PCI', 'SOC', 'ISO', 'NIST', 'Internal', 'External', 'Other'],
  questionnaire: ['Client', 'Third-party', 'PCI SAQ', 'Other'],
  vendor_assessment: ['Initial', 'Periodic', 'Incident'],
  general: [],
};
```

### Zod Schemas (add to `src/lib/schemas/index.ts`)

```typescript
export const createFolderSchema = z.object({
  name: z.string().min(1).max(255),
  category: z.enum(['policy','contract','audit_report','questionnaire','vendor_assessment','general']),
  parent_folder_id: z.string().uuid().nullable().optional(),
  description: z.string().max(1000).optional(),
});

export const updateDocumentCategorySchema = z.object({
  category: z.enum(['policy','contract','audit_report','questionnaire','vendor_assessment','general']).optional(),
  sub_category: z.string().max(100).optional(),
  folder_id: z.string().uuid().nullable().optional(),
  sensitivity: z.enum(['public','internal','confidential','restricted']).optional(),
  reference_id: z.string().max(50).optional(),
});

export const createDocumentVersionSchema = z.object({
  version_label: z.string().min(1).max(100),
  notes: z.string().max(2000).optional(),
});

export const publishDocumentVersionSchema = z.object({
  version_id: z.string().uuid(),
});
```

### API Routes

| Method | Path | Request Body | Response |
|--------|------|-------------|----------|
| GET | `/api/v1/folders` | query: `?category=` | `{ data: DocumentFolder[] }` |
| POST | `/api/v1/folders` | `createFolderSchema` | `{ data: DocumentFolder }` |
| GET | `/api/v1/folders/[folderId]` | — | `{ data: DocumentFolder & { children: DocumentFolder[], documents: Document[] } }` |
| PATCH | `/api/v1/folders/[folderId]` | `{ name?, description?, parent_folder_id? }` | `{ data: DocumentFolder }` |
| DELETE | `/api/v1/folders/[folderId]` | — | `{ data: { success: true } }` |
| GET | `/api/v1/documents/[documentId]/versions` | — | `{ data: DocumentVersion[] }` |
| POST | `/api/v1/documents/[documentId]/versions` | `createDocumentVersionSchema` | `{ data: DocumentVersion }` — snapshots current section versions |
| GET | `/api/v1/documents/[documentId]/versions/[versionId]` | — | `{ data: DocumentVersion }` |
| PATCH | `/api/v1/documents/[documentId]/versions/[versionId]` | `{ status }` | `{ data: DocumentVersion }` |
| POST | `/api/v1/documents/[documentId]/publish` | `{ version_label, notes? }` | Creates snapshot, sets status=published |
| POST | `/api/v1/documents/import` | multipart: file (.md, .txt, .docx) + `category`, `sub_category`, `folder_id` | Extend existing import route |

### UI Components

| File | Description |
|------|-------------|
| `src/app/(app)/documents/page.tsx` | **Refactor**: Add category tab bar across top (All, Policies, Contracts, Audits, Questionnaires, Assessments). Add collapsible folder tree in left panel. Filter documents by selected category + folder. |
| `src/components/documents/folder-tree.tsx` | Recursive tree component. Each node shows folder name, document count, expand/collapse. Right-click context menu: New subfolder, Rename, Delete. Drag documents into folders. |
| `src/components/documents/category-tabs.tsx` | Horizontal tab bar with badge counts per category. Maps to `DocumentCategory` enum. |
| `src/components/documents/document-card.tsx` | **Enhance**: Add category badge, sub_category tag, sensitivity indicator, version status badge (draft/published/active), reference_id display. |
| `src/components/documents/version-manager.tsx` | Panel showing version list with status badges. Actions: Create Snapshot, Publish, Archive, Restore. Compare button (future: diff view). |
| `src/components/import/import-dialog.tsx` | **Enhance**: Add .docx to accepted file types. Add category/sub_category/folder dropdowns to import form. |

### Background Job

```typescript
// src/inngest/functions/parse-docx.ts
// Event: 'document/docx.import'
// Payload: { documentId, fileUrl }
// Process: Download DOCX from Supabase Storage → mammoth.convertToHtml() →
//   parse HTML headings into sections → create document_sections + section_versions
// Reuse pattern from existing import route's markdown heading parser
```

### New Dependency
- `mammoth` ^1.8.0 — DOCX to HTML conversion (pure JS, no native deps)

### Files Created/Modified (~18)
- **New**: `src/types/folder.ts`, `src/app/api/v1/folders/route.ts`, `src/app/api/v1/folders/[folderId]/route.ts`, `src/app/api/v1/documents/[documentId]/versions/route.ts`, `src/app/api/v1/documents/[documentId]/versions/[versionId]/route.ts`, `src/app/api/v1/documents/[documentId]/publish/route.ts`, `src/components/documents/folder-tree.tsx`, `src/components/documents/category-tabs.tsx`, `src/components/documents/version-manager.tsx`, `src/inngest/functions/parse-docx.ts`, `supabase/migrations/00004_dms_overhaul.sql`
- **Modified**: `src/app/(app)/documents/page.tsx`, `src/components/documents/document-card.tsx` (or equivalent), `src/components/import/import-dialog.tsx`, `src/lib/schemas/index.ts`, `src/lib/supabase/database.types.ts`, `src/inngest/client.ts`, `src/components/layout/left-sidebar.tsx`

---

## Phase 2: Contract Management + Redlining

### Problem
No contract entity, lifecycle, parties tracking, clause extraction, or redlining capability exists.

### Database Migration: `00005_contract_management.sql`

```sql
CREATE TABLE contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  contract_type text NOT NULL CHECK (contract_type IN ('client','third_party','employee','contractor','nda','sla','dpa','other')),
  title text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','negotiation','pending_signature','active','expired','terminated','renewed')),
  parties jsonb NOT NULL DEFAULT '[]',
  effective_date date,
  expiration_date date,
  auto_renew boolean DEFAULT false,
  renewal_notice_days integer DEFAULT 30,
  renewal_terms text,
  value_amount numeric,
  value_currency text DEFAULT 'USD',
  key_terms jsonb DEFAULT '{}',
  owner_id uuid REFERENCES auth.users(id),
  department_id uuid REFERENCES departments(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE contract_clauses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  section_id uuid REFERENCES document_sections(id) ON DELETE SET NULL,
  clause_type text NOT NULL, -- 'liability','indemnification','termination','sla','confidentiality','ip','dispute','payment','data_processing'
  original_text text NOT NULL,
  proposed_text text,
  status text NOT NULL DEFAULT 'original'
    CHECK (status IN ('original','proposed','accepted','rejected','counter_proposed')),
  proposed_by uuid REFERENCES auth.users(id),
  reviewed_by uuid REFERENCES auth.users(id),
  risk_level text CHECK (risk_level IN ('high','medium','low','none')),
  ai_analysis text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE contract_comparisons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  compared_against_type text NOT NULL CHECK (compared_against_type IN ('regulation','standard','policy','template')),
  compared_against_id text NOT NULL,
  findings jsonb NOT NULL DEFAULT '[]',
  risk_score numeric,
  non_compliant_clauses jsonb DEFAULT '[]',
  recommendations jsonb DEFAULT '[]',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_contracts_org_status ON contracts(org_id, status);
CREATE INDEX idx_contracts_expiration ON contracts(org_id, expiration_date) WHERE status = 'active';
CREATE INDEX idx_contract_clauses_contract ON contract_clauses(contract_id);
CREATE INDEX idx_contract_comparisons_contract ON contract_comparisons(contract_id);

-- RLS (same org-scoped pattern as policies)
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_clauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_comparisons ENABLE ROW LEVEL SECURITY;
-- ... standard org-scope SELECT/INSERT/UPDATE/DELETE policies
```

### Key API Routes

| Method | Path | Purpose |
|--------|------|---------|
| GET/POST | `/api/v1/contracts` | List (filter by type/status/expiring) / Create |
| GET/PATCH/DELETE | `/api/v1/contracts/[contractId]` | CRUD |
| GET/POST | `/api/v1/contracts/[contractId]/clauses` | List / Extract clauses (manual or AI) |
| PATCH | `/api/v1/contracts/[contractId]/clauses/[clauseId]` | Accept/reject/counter clause |
| POST | `/api/v1/contracts/[contractId]/compare` | AI compare against regulation/policy |
| POST | `/api/v1/contracts/[contractId]/redline` | AI generate redline suggestions for demanding clauses |
| POST | `/api/v1/contracts/[contractId]/extract-clauses` | Trigger AI clause extraction from document |

### AI-Powered Features

**Clause Extraction** (`extract-clauses` Inngest function):
- Input: Contract document content (all sections)
- Process: Gemini extracts clause boundaries, classifies type, assesses risk level
- Output: Array of `contract_clauses` rows with `clause_type`, `original_text`, `risk_level`, `ai_analysis`

**Redline Engine** (`POST /contracts/[id]/redline`):
- Input: Contract document + user's existing policies + clause concerns
- Process: Gemini identifies clauses where the other party demands things the user doesn't currently do
- Output: For each problematic clause — the original text, why it's problematic, proposed alternate language that aligns with user's policies while potentially satisfying the other party

**Contract Comparison** (`POST /contracts/[id]/compare`):
- Input: Contract key_terms JSON + target regulation/standard/policy
- Process: Gemini compares obligations against requirements
- Output: Non-compliant clauses, missing clauses, risk score, recommendations

### UI Pages

| Page | Description |
|------|-------------|
| `/contracts` | List with tabs: All, Client, Third-party, Employee, Contractor. Expiration warning badges (red: <30 days, yellow: <90 days). Status filter. |
| `/contracts/[contractId]` | Tabbed detail: Overview (parties, dates, value), Document (embedded editor), Clauses (extracted clause list with risk badges), Comparisons (results of regulation/policy checks), Redlines (proposed changes with accept/reject). |
| `/contracts/new` | Wizard: (1) Type + title + parties, (2) Upload or create document, (3) Key dates + terms, (4) Review. |

### Background Jobs
- `extract-clauses.ts`: `contract/clauses.extract` event — AI clause extraction
- `compare-contract.ts`: `contract/compare.requested` — AI comparison
- `check-contract-expirations.ts`: **cron daily 6AM** — flag contracts expiring within `renewal_notice_days`, create notifications

### Notification Types to Add
- `contract_expiring` — "Contract {title} expires in {days} days"
- `contract_clause_proposed` — "New clause proposal on {title}"
- `contract_non_compliance` — "Non-compliance detected in {title}"

---

## Phase 3: Regulation & Standards Knowledgebases + Live Change Scanning

### Problem
No machine-readable regulation or standards data. Compliance scoring is domain-level only. Change scanning is a stub. No way to track US state regulations or global data regulations.

### Update Strategy (User Requirement: Cost-efficient, scalable, thorough, high-quality)

**Automated updates (weekly)**:
1. **Inngest cron** runs weekly (Sunday 3AM for regulations, Sunday 4AM for standards)
2. Each function iterates through configured `change_sources` of type `regulation_kb` or `standard_kb`
3. Uses **Tavily web search API** (already in user_settings schema) to search for recent updates to each tracked regulation/standard
4. Gemini parses search results → extracts structured update data → diffs against stored requirements/controls
5. Creates `regulation_updates` entries for any detected changes
6. Creates `change_events` with type `regulatory_update` or `industry_standard` for each significant update
7. Cost control: Tavily search is ~$0.01/query, Gemini context is token-budgeted. Weekly scan of ~50 regulations + ~10 standards ≈ 60 queries ≈ $0.60/week + Gemini tokens (~$2-5/week depending on changes found)

**Manual updates**:
- Admin UI to add/edit regulations and standards directly
- AI-assisted: when adding a new regulation, paste the URL or text → Gemini extracts structured requirements into JSON
- **Bulk AI suggestion**: "Suggest updates across all documents affected by this regulation change" button → Gemini analyzes all linked policies/contracts and proposes specific text changes for each

**Seed data**:
- Ship with pre-built JSON for major regulations and standards (see list below)
- Stored in `src/lib/constants/seed-regulations.ts` and `src/lib/constants/seed-standards.ts`
- Applied via a seed API route or migration insert

### Database Migration: `00006_knowledgebases.sql`

```sql
-- Global tables (not org-scoped — shared across all orgs)
CREATE TABLE regulations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction text NOT NULL,              -- 'US:federal', 'US:CA', 'US:NY', 'EU', 'UK', etc.
  jurisdiction_type text NOT NULL CHECK (jurisdiction_type IN ('federal','state','international','industry')),
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,         -- 'CCPA', 'GDPR', 'HIPAA', 'FERPA', etc.
  version text,
  effective_date date,
  last_amended_date date,
  summary text,
  full_text_url text,
  source_authority text,                   -- 'California Attorney General', 'EU Parliament', etc.
  requirements jsonb NOT NULL DEFAULT '[]', -- [{id, section, title, description, controls:[], keywords:[]}]
  affected_domains text[] DEFAULT '{}',    -- maps to policy_domains
  metadata jsonb DEFAULT '{}',
  last_checked_at timestamptz,
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE standards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  framework text NOT NULL,                 -- 'PCI-DSS', 'ISO-27001', 'SOC-2', 'NIST-CSF', 'NIST-800-53', etc.
  version text NOT NULL,
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  issuing_body text,                       -- 'PCI SSC', 'ISO/IEC', 'AICPA', 'NIST', etc.
  summary text,
  full_text_url text,
  controls jsonb NOT NULL DEFAULT '[]',    -- [{id, family, title, description, sub_controls:[], mapping:[]}]
  domains text[] DEFAULT '{}',
  metadata jsonb DEFAULT '{}',
  last_checked_at timestamptz,
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(framework, version)
);

CREATE TABLE regulation_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  regulation_id uuid REFERENCES regulations(id) ON DELETE CASCADE,
  standard_id uuid REFERENCES standards(id) ON DELETE CASCADE,
  update_type text NOT NULL CHECK (update_type IN ('new','amendment','repeal','guidance','enforcement')),
  title text NOT NULL,
  summary text,
  source_url text,
  affected_requirements jsonb DEFAULT '[]', -- [{requirement_id, change_type: 'added'|'modified'|'removed', before, after}]
  severity text CHECK (severity IN ('critical','high','medium','low','informational')),
  detected_at timestamptz NOT NULL DEFAULT now(),
  detected_by text DEFAULT 'system',       -- 'system' or user_id
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (regulation_id IS NOT NULL OR standard_id IS NOT NULL)
);

-- Indexes
CREATE INDEX idx_regulations_jurisdiction ON regulations(jurisdiction_type, jurisdiction);
CREATE INDEX idx_regulations_short_code ON regulations(short_code);
CREATE INDEX idx_standards_framework ON standards(framework);
CREATE INDEX idx_regulation_updates_date ON regulation_updates(detected_at DESC);

-- RLS: regulations and standards are globally readable (no org_id)
ALTER TABLE regulations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read regulations" ON regulations
  FOR SELECT USING (auth.uid() IS NOT NULL);
-- INSERT/UPDATE/DELETE restricted to service role (admin/system only)

ALTER TABLE standards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read standards" ON standards
  FOR SELECT USING (auth.uid() IS NOT NULL);

ALTER TABLE regulation_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read updates" ON regulation_updates
  FOR SELECT USING (auth.uid() IS NOT NULL);
```

### Seed Data (Pre-built JSON)

**Regulations** (~25 entries):
- US Federal: HIPAA, FERPA, GLBA, FISMA, SOX, COPPA, FCRA
- US State Privacy: CCPA/CPRA (CA), VCDPA (VA), CPA (CO), CTDPA (CT), UCPA (UT), TDPSA (TX), ICDPA (IN), TIPA (TN), MTCDPA (MT), FDBR (FL), OCPA (OR)
- International: GDPR, UK GDPR, PIPEDA (Canada), LGPD (Brazil), POPIA (South Africa), PDPA (Singapore), APP (Australia)

**Standards** (~12 entries):
- PCI DSS v4.0 (12 requirements, ~300 sub-controls)
- ISO 27001:2022 (93 controls in Annex A)
- SOC 2 (5 Trust Service Criteria)
- NIST CSF 2.0 (6 functions, 22 categories)
- NIST SP 800-53 Rev 5 (20 families, ~1000 controls)
- FedRAMP (based on NIST 800-53, 3 impact levels)
- CIS Controls v8 (18 controls, 153 safeguards)
- ISO 22301 (business continuity)
- ISO 27701 (privacy)
- DORA (EU digital operational resilience)
- NIS2 (EU network/info security)
- CMMC 2.0 (DoD cybersecurity maturity)

### Inngest Functions

**`sync-regulations.ts`** — cron: `0 3 * * 0` (weekly Sunday 3AM)
```
For each tracked regulation:
  1. Tavily search: "{regulation.name} {regulation.short_code} amendment update {currentYear}"
  2. Filter results by date (last 7 days) and source authority
  3. For each relevant result:
     a. Gemini: "Extract structured update from this article. What requirements changed?"
     b. Diff against stored regulation.requirements
     c. If changes found: upsert regulation, create regulation_update entry
     d. Create change_event with type='regulatory_update', severity based on scope of change
  4. Update regulation.last_checked_at
```

**`sync-standards.ts`** — cron: `0 4 * * 0` (weekly Sunday 4AM)
Same pattern for standards. Search for "{standard.framework} {standard.version} update".

**`scan-change-source.ts`** — cron: `0 */6 * * *` (every 6 hours)
```
For each active change_source with scan_frequency != 'manual':
  Skip if last_scanned_at is more recent than frequency allows
  Based on source_type:
    'regulatory_feed': Check configured RSS/API endpoints
    'news_api': Tavily search for "{source.domains} regulation compliance change"
    'legal_database': Check configured legal DB endpoints
    'internal': Skip (manual only)
  For each detected change:
    Create change_event
    Run AI impact assessment against affected policies
    Create change_impact entries
    Send notifications
  Update source.last_scanned_at
```

### API Routes

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/v1/regulations` | List with filters: `?jurisdiction=US:CA&type=state` |
| GET | `/api/v1/regulations/[id]` | Full detail with requirements array |
| GET | `/api/v1/regulations/search` | Full-text search: `?q=data+breach+notification` |
| POST | `/api/v1/regulations` | Admin: create new regulation (or AI-assisted from URL) |
| PATCH | `/api/v1/regulations/[id]` | Admin: update regulation |
| GET | `/api/v1/standards` | List all standards |
| GET | `/api/v1/standards/[id]` | Full detail with controls hierarchy |
| POST | `/api/v1/standards` | Admin: create new standard |
| PATCH | `/api/v1/standards/[id]` | Admin: update standard |
| GET | `/api/v1/knowledgebase/updates` | Recent regulation/standard updates with pagination |
| POST | `/api/v1/knowledgebase/sync` | Manual sync trigger |
| POST | `/api/v1/knowledgebase/suggest-updates` | AI: analyze a regulation change and suggest document updates across all affected policies/contracts |

### AI-Assisted Manual Updates

**"Import from URL" flow**:
1. User pastes a regulation/standard URL
2. Gemini fetches and parses the page (via Tavily extract or direct fetch)
3. Extracts: name, jurisdiction, requirements/controls as structured JSON, effective dates
4. User reviews, edits, confirms
5. Saved to regulations/standards table

**"Suggest Updates" flow** (bulk AI suggestions):
1. Triggered when a regulation_update is created (or manually)
2. System finds all policies/contracts with compliance_frameworks or affected_domains matching the regulation
3. For each affected document:
   - Gemini compares the regulation change against document content
   - Produces specific text suggestions: "In section X, change Y to Z because of requirement Q"
4. Suggestions queued for human review

### UI Pages

| Page | Description |
|------|-------------|
| `/regulations` | Browse by jurisdiction type tabs (Federal, State, International, Industry). US state list with coverage indicators. Search bar. |
| `/regulations/[id]` | Regulation detail: summary, effective date, source authority, requirements tree (expandable), linked policies (from compliance_mappings in Phase 4), recent updates timeline. |
| `/standards` | Card grid of frameworks. Each card shows: name, version, issuing body, control count, coverage %. |
| `/standards/[id]` | Standard detail: control hierarchy tree (expandable families → controls → sub-controls), coverage status per control, linked policies. |
| `/knowledgebase/updates` | Timeline feed of recent regulation/standard updates. Severity badges. "Suggest Updates" action button per update. |

---

## Phase 4: Compliance Engine + Control-Level Scoring + Non-Compliance Alerts

### Problem
Compliance scoring is domain-level only ("does a policy exist for this domain?"). No control-level mapping. No evidence tracking. No document-to-JSON conversion for automated comparison. No non-compliance alerts.

### Database Migration: `00007_compliance_engine.sql`

```sql
CREATE TABLE compliance_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  policy_id uuid REFERENCES policies(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE CASCADE,
  standard_id uuid REFERENCES standards(id) ON DELETE SET NULL,
  regulation_id uuid REFERENCES regulations(id) ON DELETE SET NULL,
  control_id text NOT NULL,
  control_title text,
  coverage_status text NOT NULL DEFAULT 'none'
    CHECK (coverage_status IN ('full','partial','none','not_applicable','compensating')),
  evidence_notes text,
  evidence_document_ids uuid[] DEFAULT '{}',
  last_assessed_at timestamptz,
  assessed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(org_id, COALESCE(policy_id, '00000000-0000-0000-0000-000000000000'),
    COALESCE(document_id, '00000000-0000-0000-0000-000000000000'), control_id)
);

CREATE TABLE compliance_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  framework text NOT NULL,
  assessment_type text NOT NULL DEFAULT 'automated'
    CHECK (assessment_type IN ('automated','manual','hybrid')),
  assessment_date timestamptz NOT NULL DEFAULT now(),
  overall_score numeric NOT NULL DEFAULT 0,
  total_controls integer NOT NULL DEFAULT 0,
  covered_controls integer NOT NULL DEFAULT 0,
  partial_controls integer NOT NULL DEFAULT 0,
  gap_count integer NOT NULL DEFAULT 0,
  control_scores jsonb NOT NULL DEFAULT '{}',
  assessor_id uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE document_json_extracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  extract_type text NOT NULL CHECK (extract_type IN ('full','clauses','requirements','terms','obligations')),
  structured_data jsonb NOT NULL,
  model_used text,
  extracted_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_compliance_mappings_org ON compliance_mappings(org_id, control_id);
CREATE INDEX idx_compliance_mappings_standard ON compliance_mappings(standard_id, control_id);
CREATE INDEX idx_compliance_assessments_org ON compliance_assessments(org_id, framework, assessment_date DESC);
CREATE INDEX idx_document_json_extracts_doc ON document_json_extracts(document_id);
```

### Key Features

**Document-to-JSON Conversion**:
- `POST /documents/[id]/extract-json` triggers Inngest function
- Gemini reads document content → produces structured JSON: obligations, requirements, controls addressed, key terms, deadlines
- Stored in `document_json_extracts` for fast comparison

**Control-Level Compliance Scoring**:
- Upgrade `GET /compliance/score` to read from `compliance_mappings`
- Score formula: `(full * 1.0 + partial * 0.5 + compensating * 0.75) / total_applicable`
- Per-framework and overall

**Non-Compliance Alerts**:
- Weekly cron (`check-compliance.ts`): re-assess all mappings
- When a regulation update changes a requirement → check if existing mappings still cover it
- If coverage drops → create `change_event` + notification

**Mapping Editor UI**:
- Matrix view: rows = controls, columns = policies/documents
- Drag-drop to assign coverage
- Bulk AI: "Auto-map my policies to this framework" → Gemini reads all policies and suggests mappings

---

## Phase 5: Security Questionnaire Wizard + GRC Process Tracking

### Problem
No questionnaire import/completion capability. No GRC process tracking (daily/weekly/monthly/quarterly/annual).

### Database Migration: `00008_questionnaires_processes.sql`

Key tables:
- `questionnaires`: title, source_type (csv/xlsx/manual), sender_name, due_date, status (imported→in_progress→ai_review→human_review→submitted), total/answered/ai_answered counts
- `questionnaire_items`: order_index, category, question, answer, ai_suggested_answer, confidence (0-1), source_references JSONB, status (unanswered→ai_draft→human_edited→approved→flagged)
- `grc_processes`: title, frequency (daily→annual), category, checklist_template JSONB, owner_id, next_due_at
- `grc_process_runs`: process_id, period_label, status (pending→in_progress→completed→overdue→skipped), checklist_state JSONB, due_at

### Questionnaire Wizard Flow

1. **Import**: Upload CSV/XLSX → parse with `xlsx` package → map columns (question, category, expected answer) → preview → confirm → creates `questionnaire` + `questionnaire_items`
2. **AI First Pass**: Inngest function iterates all items → for each question, searches all org policies/documents/contracts via Gemini → generates suggested answer with confidence score + source references (which document, which section, excerpt)
3. **Human Review**: Question-by-question UI showing: question text, AI suggestion with confidence badge (green >0.8, yellow >0.5, red <0.5), source references with clickable links to the referenced document section, text field to edit/override, Approve/Flag buttons
4. **Export**: Generate completed questionnaire as CSV/XLSX/PDF matching original format

### GRC Process Templates (Seed Data)

Pre-built process templates:
- **Daily**: Security log review, incident queue check, backup verification
- **Weekly**: Vulnerability scan review, access review queue, policy exception review, change management review
- **Monthly**: Risk register review, compliance dashboard review, vendor scorecard update, security metrics reporting
- **Quarterly**: Business continuity test, disaster recovery test, penetration test review, board risk report
- **Semi-Annual**: Policy comprehensive review, vendor deep-dive assessment, training program update
- **Annual**: Full risk assessment, compliance audit prep, policy suite annual review, business impact analysis, insurance review

### New Dependency
- `xlsx` ^0.18.5 — CSV/XLSX parsing and generation

---

## Phase 6: Vendor Assessment + Risk Register

### Problem
No vendor entity, assessment workflow, website scanning, or risk register.

### Database Migration: `00009_vendor_risk.sql`

Key tables:
- `vendors`: name, website_url, category, criticality (critical→low), status (active→terminated), primary_contact JSONB, contract_id FK, last/next_assessed_at
- `vendor_assessments`: vendor_id, type (initial/periodic/incident_triggered), status, risk_score, risk_level, findings JSONB, website_scan_results JSONB, security_materials JSONB, report_document_id FK
- `risk_register`: title, category (operational/compliance/security/financial/strategic/vendor/legal), source_type + source_id (link to originating record), likelihood (5 levels), impact (5 levels), risk_score (computed), status (open→closed), mitigation_plan, owner_id, due_date

### Vendor Website Scan (Inngest Function)
1. Tavily search: "{vendor.website_url} security" and "{vendor.name} SOC 2 ISO 27001 security"
2. Fetch vendor website → look for: `/security`, `/trust`, `/privacy`, `/compliance` pages
3. Gemini analysis: Does the vendor have SOC 2? ISO 27001? Privacy policy? Security page? Incident response disclosure?
4. Score and store results in `website_scan_results` JSONB

### Risk Register Features
- 5x5 heatmap visualization (likelihood × impact)
- Auto-create risks from: vendor assessments (high risk findings), compliance gaps, change events, contract non-compliance
- Mitigation tracking with due dates and owner assignment
- Risk trend over time (monthly snapshots)

---

## Phase 7: AI Policy Content Generation + Collaboration

### Problem
Policy wizard creates records but no document content. No real-time collaboration.

### Database Migration: `00011_collab_templates.sql`

Key tables:
- `policy_templates`: domain, framework, template_sections JSONB [{title, depth, prompt, required}], is_system
- `collaboration_sessions`: document_id, active_users JSONB, yjs_state bytea

### AI Policy Generation Flow
1. After policy wizard Phase 6 (review), user clicks "Generate Policy Document"
2. System selects appropriate `policy_template` based on domain + frameworks
3. Creates a new `document` with category='policy', links it via `policy_documents`
4. Inngest function `generate-policy-content`:
   - Uses policy_profile (org info, industry, tech stack, team size from wizard)
   - Uses template_sections as outline
   - Uses regulation requirements (from Phase 3 knowledgebase) as context
   - Gemini generates each section with policy-specific prompts
5. Document opens in editor for human review

### Real-Time Collaboration (Optional Sub-Phase)
- Add `@tiptap/extension-collaboration` + `@hocuspocus/server` + `yjs`
- WebSocket endpoint at `/api/v1/collab/[documentId]`
- Presence indicators (avatars + cursor positions) in editor
- This is a significant infrastructure addition — can be deferred if not immediately needed

### New Dependencies
- `@hocuspocus/server`, `@tiptap/extension-collaboration`, `@tiptap/extension-collaboration-cursor`, `yjs`, `y-protocols` (only if collaboration is included)

---

## Cross-Cutting: Files Modified in Every Phase

| File | Change |
|------|--------|
| `src/lib/supabase/database.types.ts` | Regenerate via `supabase gen types typescript` |
| `src/types/database.ts` | Add convenience type aliases for new tables |
| `src/lib/schemas/index.ts` | Add Zod schemas for every new entity |
| `src/components/layout/left-sidebar.tsx` | Add nav items: Contracts, Regulations, Standards, Questionnaires, Processes, Vendors, Risks |
| `src/app/(app)/dashboard/page.tsx` | Add widgets: contract expirations, compliance trends, process overdue, vendor risk summary |
| `src/app/api/v1/inngest/route.ts` | Register new Inngest functions |
| `src/inngest/client.ts` | Add event type definitions |
| `src/lib/constants/notification-types.ts` | Add: contract_expiring, vendor_assessment_due, process_overdue, questionnaire_completed, non_compliance_detected, regulation_update_detected |

---

## Verification Strategy (Per Phase)

1. `npx tsc --noEmit` — 0 TypeScript errors in `src/`
2. `SUPABASE_ACCESS_TOKEN=... npx supabase db push` — migration applied
3. `npm run dev` — new pages load without errors
4. Manual API testing via browser/curl for each new route
5. `npm test` — new tests pass, existing tests unbroken

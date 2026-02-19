# Enterprise Policy & Document Management Platform

## Implementation Plan — 10 Phases

---

## 1. Product Vision

Transform Documentor into an enterprise platform that manages organizational policies and their supporting documents. The system:

- Creates policies and documents using AI generation (handled by separate generation engine team)
- Organizes policies by department and compliance domain
- Monitors external regulatory/legal changes AND internal organizational changes that affect policies
- Notifies responsible parties when policies need attention
- Automates updates or flags policies for human review
- Tracks the full lifecycle of every policy from draft through retirement

**Key distinction:** A *Policy* is a container (like a project) that holds one or more *Documents*. A document can also exist independently outside any policy. Policies have lifecycles, ownership, compliance mappings, and change monitoring. Documents have content, versions, and validation.

---

## 2. Data Model

### 2.1 Organizational Hierarchy

```
Organization (tenant)
  └── Departments
        └── Users (with department-scoped roles)
              └── Policies (owned by department)
                    └── Policy Documents (the actual content)
                          └── Sections → Section Versions
```

### 2.2 Core Tables

#### Organizations (existing — extend)

| Column         | Type           | Notes                                    |
|----------------|----------------|------------------------------------------|
| id             | uuid PK        |                                          |
| name           | text           |                                          |
| slug           | text UNIQUE    |                                          |
| industry       | text           | NEW: for change detection relevance      |
| country        | text           | NEW: jurisdiction for regulatory monitoring |
| employee_count | text           | NEW: for policy scoping                  |
| tier           | text           | free/pro/enterprise                      |
| settings       | jsonb          |                                          |
| created_at     | timestamptz    |                                          |

#### Departments (NEW)

| Column         | Type           | Notes                                    |
|----------------|----------------|------------------------------------------|
| id             | uuid PK        |                                          |
| org_id         | uuid FK → organizations |                               |
| name           | text           | e.g., "Information Security", "Human Resources", "Legal" |
| description    | text           |                                          |
| policy_domains | text[]         | which policy domains this dept owns      |
| created_at     | timestamptz    |                                          |
| updated_at     | timestamptz    |                                          |

`UNIQUE(org_id, name)`

#### Users / Profiles (existing — extend)

| Column         | Type           | Notes                                    |
|----------------|----------------|------------------------------------------|
| id             | uuid PK        | = auth.users.id                          |
| org_id         | uuid FK → organizations |                               |
| department_id  | uuid FK → departments NULL | NEW: department assignment  |
| display_name   | text           |                                          |
| email          | text           |                                          |
| role           | text           | CHANGED: 'admin' \| 'department_head' \| 'user' |
| created_at     | timestamptz    |                                          |

**Role hierarchy:**
- **admin** — full access to all org data, all policies, all departments, system settings
- **department_head** — full access within their department's policies and documents, can approve/publish, manage dept users
- **user** — read/edit access to policies in their department, can draft and submit for review, cannot approve/publish

#### Policies (NEW)

| Column                | Type           | Notes                                    |
|-----------------------|----------------|------------------------------------------|
| id                    | uuid PK        |                                          |
| org_id                | uuid FK → organizations |                               |
| department_id         | uuid FK → departments |                                |
| domain                | text           | e.g., 'information-security', 'hr', 'legal', 'access-control' |
| title                 | text           | e.g., "Information Security Policy"      |
| description           | text           |                                          |
| status                | text           | 'draft' \| 'in_review' \| 'approved' \| 'published' \| 'needs_update' \| 'retired' |
| version               | integer        | DEFAULT 1 — increments on publish        |
| owner_id              | uuid FK → profiles | policy owner (usually dept head)      |
| reviewer_id           | uuid FK → profiles NULL | assigned reviewer              |
| compliance_frameworks | text[]         | e.g., ['iso-27001', 'soc-2', 'gdpr', 'hipaa'] |
| policy_profile        | jsonb          | wizard questionnaire answers             |
| review_cycle_days     | integer        | DEFAULT 365 — triggers notifications     |
| last_reviewed_at      | timestamptz    |                                          |
| next_review_at        | timestamptz    |                                          |
| published_at          | timestamptz    |                                          |
| created_at            | timestamptz    |                                          |
| updated_at            | timestamptz    |                                          |

#### Policy Documents (link table — policies contain documents)

| Column        | Type           | Notes                                    |
|---------------|----------------|------------------------------------------|
| id            | uuid PK        |                                          |
| policy_id     | uuid FK → policies |                                      |
| document_id   | uuid FK → documents |                                     |
| document_role | text           | 'policy-statement', 'procedures', 'guidelines', 'checklist', 'form', 'training', 'appendix', or custom |
| order_index   | integer        |                                          |
| is_required   | boolean        | DEFAULT false — template can mark some doc types as required |
| created_at    | timestamptz    |                                          |

`UNIQUE(policy_id, document_id)`

#### Documents (existing — no schema changes)

Documents remain independent entities. They CAN belong to a policy via `policy_documents`, but don't have to. A document doesn't know or care if it's in a policy — the relationship is managed by the join table.

### 2.3 Change Detection Tables

#### Change Sources (NEW)

| Column         | Type           | Notes                                    |
|----------------|----------------|------------------------------------------|
| id             | uuid PK        |                                          |
| org_id         | uuid FK → organizations |                               |
| name           | text           | e.g., "US Federal Register", "EU Official Journal", "Internal HR System" |
| source_type    | text           | 'regulatory_feed' \| 'news_api' \| 'legal_database' \| 'internal' \| 'manual' |
| config         | jsonb          | API keys, URLs, filters, schedule        |
| domains        | text[]         | which policy domains this source is relevant to |
| is_active      | boolean        | DEFAULT true                             |
| last_scanned_at| timestamptz    |                                          |
| scan_frequency | text           | 'hourly' \| 'daily' \| 'weekly' \| 'manual' |
| created_at     | timestamptz    |                                          |

#### Change Events (NEW)

| Column           | Type           | Notes                                    |
|------------------|----------------|------------------------------------------|
| id               | uuid PK        |                                          |
| org_id           | uuid FK → organizations |                               |
| source_id        | uuid FK → change_sources NULL | NULL for manual entries  |
| event_type       | text           | 'regulatory_update' \| 'legal_change' \| 'industry_standard' \| 'internal_change' \| 'vendor_change' \| 'org_restructure' |
| title            | text           |                                          |
| summary          | text           | AI-generated or user-provided summary    |
| details          | text           | full text/link to source                 |
| source_url       | text NULL      |                                          |
| affected_domains | text[]         | which policy domains this affects        |
| severity         | text           | 'critical' \| 'high' \| 'medium' \| 'low' \| 'informational' |
| status           | text           | 'new' \| 'acknowledged' \| 'in_progress' \| 'resolved' \| 'dismissed' |
| detected_at      | timestamptz    |                                          |
| acknowledged_by  | uuid FK → profiles NULL |                               |
| resolved_at      | timestamptz    |                                          |
| created_at       | timestamptz    |                                          |

#### Change Impacts (NEW — links changes to affected policies)

| Column            | Type           | Notes                                    |
|-------------------|----------------|------------------------------------------|
| id                | uuid PK        |                                          |
| change_event_id   | uuid FK → change_events |                              |
| policy_id         | uuid FK → policies |                                    |
| impact_summary    | text           | AI-generated: "This change requires updating Section 4.2 regarding data retention periods" |
| affected_sections | text[]         | section IDs that need updating           |
| action_taken      | text           | 'none' \| 'auto_updated' \| 'manual_update' \| 'dismissed' \| 'review_requested' |
| action_by         | uuid FK → profiles NULL |                               |
| action_at         | timestamptz    |                                          |
| created_at        | timestamptz    |                                          |

### 2.4 Review & Approval Tables

#### Policy Reviews (NEW)

| Column           | Type           | Notes                                    |
|------------------|----------------|------------------------------------------|
| id               | uuid PK        |                                          |
| policy_id        | uuid FK → policies |                                      |
| initiated_by     | uuid FK → profiles | who submitted for review             |
| reviewer_id      | uuid FK → profiles | who is reviewing                     |
| status           | text           | 'pending' \| 'in_progress' \| 'approved' \| 'changes_requested' \| 'rejected' |
| review_type      | text           | 'initial' \| 'periodic' \| 'change_triggered' \| 'manual' |
| trigger_event_id | uuid FK → change_events NULL | what triggered this review |
| summary          | text           | reviewer's overall assessment            |
| completed_at     | timestamptz    |                                          |
| created_at       | timestamptz    |                                          |

#### Review Comments (NEW)

| Column      | Type           | Notes                                    |
|-------------|----------------|------------------------------------------|
| id          | uuid PK        |                                          |
| review_id   | uuid FK → policy_reviews |                              |
| document_id | uuid FK → documents NULL | if comment is on a specific document |
| section_id  | uuid FK → document_sections NULL | if comment is on a specific section |
| author_id   | uuid FK → profiles |                                     |
| content     | text           |                                          |
| is_resolved | boolean        | DEFAULT false                            |
| resolved_by | uuid FK → profiles NULL |                               |
| created_at  | timestamptz    |                                          |

### 2.5 Notification Tables

#### Notifications (existing — extend)

| Column          | Type           | Notes                                    |
|-----------------|----------------|------------------------------------------|
| id              | uuid PK        |                                          |
| org_id          | uuid FK → organizations |                               |
| user_id         | uuid FK → profiles | recipient                            |
| type            | text           | see notification types below             |
| title           | text           |                                          |
| message         | text           |                                          |
| policy_id       | uuid FK → policies NULL |                               |
| document_id     | uuid FK → documents NULL |                              |
| change_event_id | uuid FK → change_events NULL |                          |
| review_id       | uuid FK → policy_reviews NULL |                         |
| is_read         | boolean        | DEFAULT false                            |
| email_sent      | boolean        | NEW: DEFAULT false — track if email was sent |
| created_at      | timestamptz    |                                          |

**Notification types:**
- `policy_review_requested` — you've been assigned to review a policy
- `policy_review_completed` — a review you submitted has been completed
- `policy_changes_requested` — reviewer requested changes on your policy
- `policy_approved` — your policy was approved
- `policy_published` — a policy in your department was published
- `change_detected` — a change was detected that affects your department's policies
- `policy_review_due` — scheduled review cycle is approaching
- `policy_review_overdue` — review is past due
- `policy_needs_update` — a change impact requires policy updates
- `document_generation_complete` — AI generation finished
- `document_generation_failed` — AI generation failed

#### Notification Preferences (NEW)

| Column            | Type           | Notes                                    |
|-------------------|----------------|------------------------------------------|
| id                | uuid PK        |                                          |
| user_id           | uuid FK → profiles |                                     |
| notification_type | text           | matches types above, or 'all'            |
| in_app            | boolean        | DEFAULT true                             |
| email             | boolean        | DEFAULT true                             |
| email_frequency   | text           | 'immediate' \| 'daily_digest' \| 'weekly_digest' |
| created_at        | timestamptz    |                                          |

`UNIQUE(user_id, notification_type)`

### 2.6 Audit Trail

#### Audit Log (NEW)

| Column        | Type           | Notes                                    |
|---------------|----------------|------------------------------------------|
| id            | uuid PK        |                                          |
| org_id        | uuid FK → organizations |                               |
| user_id       | uuid FK → profiles |                                     |
| action        | text           | 'policy.created' \| 'policy.status_changed' \| 'document.edited' \| 'review.approved' \| etc. |
| resource_type | text           | 'policy' \| 'document' \| 'section' \| 'review' \| 'change_event' |
| resource_id   | uuid           |                                          |
| details       | jsonb          | action-specific data (old_status, new_status, etc.) |
| ip_address    | text NULL      |                                          |
| created_at    | timestamptz    |                                          |

### 2.7 RLS Strategy

All new tables follow the existing pattern:
- `org_id IN (SELECT get_user_org_ids())` for org scoping
- Department-scoped access: department_heads and users only see rows where `department_id` matches their profile's `department_id`
- Admins bypass department scoping (see all)
- Service role bypasses all RLS for background jobs

---

## 3. Policy Lifecycle

```
[Create] → DRAFT → IN_REVIEW → APPROVED → PUBLISHED
               ↑                                  │
               └── CHANGES_REQUESTED              │
                                                  ↓
                                           NEEDS_UPDATE ← (change detected)
                                                  │
                                                  ↓
                                           (back to IN_REVIEW)

                                            RETIRED (end of life)
```

**Status transitions:**
- `draft → in_review` — User submits for review (creates `policy_reviews` record)
- `in_review → approved` — Reviewer approves
- `in_review → draft` — Reviewer requests changes (back to editing)
- `approved → published` — Admin/dept head publishes (sets `published_at`, increments version)
- `published → needs_update` — Change detected or review cycle due
- `needs_update → in_review` — Updated policy submitted for re-review
- `Any → retired` — Policy is no longer applicable

**Scheduled reviews:** A cron job checks `next_review_at` daily. When due, sends `policy_review_due` notification and can auto-set status to `needs_update`.

---

## 4. Change Detection Engine

### 4.1 External Scanning

The system monitors external sources for changes relevant to the organization's policies.

**Source types:**
- Regulatory feeds — government gazettes, regulatory body RSS/APIs (e.g., Federal Register, EU Official Journal)
- News APIs — filtered industry news for relevant regulatory/legal changes
- Legal databases — legal update services (via API or web scraping)
- Industry standards — ISO, NIST, CIS updates

**Scanning flow:**
1. Cron job triggers scan based on `change_sources.scan_frequency`
2. Fetches new items since `last_scanned_at`
3. AI classifies each item: which policy domains are affected? What severity?
4. Creates `change_events` for relevant items
5. AI generates impact assessments per affected policy → creates `change_impacts`
6. Sends notifications to policy owners and department heads

### 4.2 Internal / Manual Changes

Users can manually log organizational changes that affect policies:
- New office/location opened
- New vendor onboarded
- Organizational restructure
- Technology stack change (new cloud provider, new tool)
- Personnel change (new CISO, new DPO)
- Incident occurred

**Manual entry form fields:**
- Event type (dropdown)
- Title
- Description
- Affected policy domains (multi-select)
- Severity
- Supporting documents (file upload)

After submission, AI determines which specific policies and sections are affected → creates `change_impacts`.

### 4.3 Impact Assessment

When a change is detected (external or internal):
1. Load all published or `needs_update` policies in the affected domains for this org
2. For each policy, AI reads the change summary + policy content
3. AI produces an impact assessment: which sections are affected, what needs to change
4. Creates `change_impacts` records
5. If severity is `critical` or `high`: auto-set policy status to `needs_update`
6. If severity is `medium` or `low`: send notification only, no status change
7. Notifications sent to policy owner + department head

---

## 5. Notification System

### 5.1 In-App Notifications

- Bell icon in top nav with unread count badge
- Notification dropdown/panel showing recent notifications
- Full notification center page at `/notifications`
- Click notification → navigates to relevant policy/document/review
- Mark as read (individual and bulk)

### 5.2 Email Notifications

- **Immediate:** Critical severity change detection, review requests
- **Daily digest:** Summary of all notifications from the past 24 hours
- **Weekly digest:** Summary of policy health, upcoming reviews, unresolved changes
- User controls frequency per notification type via Notification Preferences

### 5.3 Notification Triggers

| Trigger                               | Recipients                          | Delivery     |
|---------------------------------------|-------------------------------------|--------------|
| Change detected (critical/high)       | Policy owner + dept head + admins   | Immediate    |
| Change detected (medium/low)          | Policy owner                        | Daily digest |
| Review cycle approaching (30 days)    | Policy owner                        | Daily digest |
| Review cycle overdue                  | Policy owner + dept head            | Immediate    |
| Review requested                      | Assigned reviewer                   | Immediate    |
| Review completed (approved)           | Policy owner                        | Immediate    |
| Review completed (changes requested)  | Policy owner                        | Immediate    |
| Policy published                      | All department users                | Daily digest |
| Document generation complete          | Requesting user                     | Immediate    |
| Document generation failed            | Requesting user + admin             | Immediate    |

---

## 6. Page-by-Page UX Specification

### 6.1 Updated Sidebar Navigation

```
Dashboard             /dashboard
Documents             /documents
  All Documents       /documents
  New Document        /documents/new/phase-1
  Document Editor     /documents/[id]
Policies              /policies
  Policy Dashboard    /policies
  All Policies        /policies/list
  New Policy          /policies/new/phase-1
  Policy Detail       /policies/[id]
Compliance            /compliance
Change Monitor        /monitor
Templates             /templates
Settings              /settings
Help                  /help
```

**Sidebar items visible based on role:**
- **admin:** All items
- **department_head:** All items (scoped to their department data)
- **user:** Dashboard, Documents, Policies (read-mostly), Templates, Settings, Help

### 6.2 Dashboard (/dashboard) — Extend Existing

Add new widgets alongside existing ones:
- **Policy Health** — donut chart: published/draft/needs_update/in_review counts
- **Upcoming Reviews** — list of policies with review dates approaching
- **Recent Changes** — latest change events with severity badges
- **Department Overview** — (dept heads/admins) status of policies per department
- Keep existing: Recent Docs, Usage Stats, Activity Feed

### 6.3 Policy Dashboard (/policies)

The main hub for policy management.

**Layout:** Full-width page with stat cards + tables

**Stat cards (top row):**
- Total policies (number)
- Published (number, green)
- Needs Update (number, amber)
- In Review (number, blue)
- Overdue Reviews (number, red)

**Sections:**
- Policies by Department — grouped cards/accordion showing each department's policies with status badges
- Recent Activity — timeline of recent policy actions (created, reviewed, published, change detected)
- Quick Actions — Create Policy, Run Compliance Check, Log Internal Change

### 6.4 Policy List (/policies/list)

**Layout:** Filterable/sortable table

**Columns:** Policy title, Department (badge), Domain (badge), Status (color-coded badge), Owner (avatar + name), Compliance frameworks (badge list), Last reviewed (relative date), Next review (relative date, red if overdue), Documents count, Actions (view, edit, review, archive)

**Filters:** Status (multi-select), Department (multi-select), Domain (multi-select), Compliance framework (multi-select), Owner, Review status (upcoming, overdue, current)

**Bulk actions:** Export selected, Request review for selected, Change owner

### 6.5 Policy Wizard (/policies/new/phase-1 through phase-6)

Six-step wizard for creating a new policy (or batch of policies).

**Phase 1: Organization Profile**
- Company name, industry, employee count (pre-filled from org settings)
- Operating countries / jurisdictions
- Website URL (optional — AI can scan for context)
- Pre-filled fields are editable

**Phase 2: Compliance & Regulatory**
- Select applicable compliance frameworks (checkboxes): ISO 27001, SOC 2, GDPR, HIPAA, PCI DSS, NIST CSF, etc.
- Select applicable regulations by jurisdiction
- Industry-specific requirements

**Phase 3: Scope & Context**
- Select department (dropdown)
- Select policy domain(s) to create (multi-select with descriptions)
- Domain categories: Information Security, Access Control, HR, Legal, Privacy, Physical Security, Business Continuity, Incident Response, Vendor Management, Change Management, Data Retention, Acceptable Use, etc.
- Preset bundles: "ISO 27001 Core", "Full ISMS", "Privacy Focus", "HR Essentials"
- Each domain shows which document types it will generate

**Phase 4: Technology & Infrastructure** (for security/IT domains)
- Cloud providers (multi-select)
- On-prem/hybrid infrastructure
- Key systems and tools
- Encryption standards
- Monitoring/SIEM tools
- This step is conditionally shown only for relevant domains

**Phase 5: People & Processes** (for HR/organizational domains)
- Security team structure
- Key roles (CISO, DPO, HR Director)
- Existing procedures to incorporate
- Training requirements
- This step is conditionally shown only for relevant domains

**Phase 6: Review & Generate**
- Summary of all wizard answers
- List of policies that will be created
- For each policy: title, domain, document types, estimated sections
- Edit individual policy titles/descriptions
- "Generate All" button → creates policies, triggers generation engine
- Progress indicators per policy during generation

Wizard data stored as `policy_profile` JSONB on each created policy.

### 6.6 Policy Detail (/policies/[id])

**Layout:** Tabbed page

**Header:**
- Policy title, domain badge, department badge
- Status badge with lifecycle bar (Draft → Review → Approved → Published)
- Owner avatar, reviewer avatar
- Action buttons: Edit, Submit for Review, Approve, Publish (based on role + status)

**Tabs:**

| Tab       | Content                                                                 |
|-----------|-------------------------------------------------------------------------|
| Overview  | Description, scope, compliance framework mappings, key metadata, change impact alerts |
| Documents | Document list with type badges, status, add/link, reorder, click to edit |
| Reviews   | Review history, current review status, comments, diff viewer            |
| Changes   | Change events affecting this policy, impact assessments, action buttons |
| Audit     | Full audit log for this policy, filterable by action type/user/date     |

### 6.7 Change Monitor (/monitor)

**Layout:** Timeline + side panel

**Main timeline:**
- Chronological list of change events (newest first)
- Each card: severity badge, title, source, affected domains, date
- Click → expands to show full details + affected policies
- Actions per event: Acknowledge, Dismiss, Create Review Tasks

**Side panel (filters):** Source type, Domain, Severity, Status (new, acknowledged, resolved), Date range

**Sub-page: Alerts (/monitor/alerts)**
- Filtered view showing only change impacts that need action
- Grouped by policy
- Action buttons: Auto-Update, Request Review, Dismiss

**Sub-page: Settings (/monitor/settings)**
- Manage change sources (add/edit/remove)
- Configure scan frequencies
- Configure domain relevance per source
- Test scan (manual trigger)

### 6.8 Compliance Dashboard (/compliance)

**Coverage Map:**
- Matrix grid: rows = policy domains, columns = compliance frameworks
- Each cell: green (covered & current), yellow (covered but stale/needs update), red (no policy), grey (not applicable)
- Click cell → drill into specific policy

**Gap Analysis:**
- List of compliance requirements not yet covered by any policy
- Grouped by framework
- "Create Policy" quick action per gap

**Statistics:**
- Overall compliance score (percentage of applicable requirements covered)
- Per-framework compliance percentage
- Trend chart (compliance over time)

### 6.9 Document Editor — Extend Existing

The existing TipTap + Dockview editor is reused for editing policy documents. Add new dockview widget panels:

- **Policy Context** — shows which policy this document belongs to, policy status, other documents in the policy
- **Compliance Mapping** — which framework requirements this document/section satisfies
- **Change Alerts** — unresolved change impacts affecting this document's sections
- **Review Comments** — comments from the current review cycle, inline per section

### 6.10 Notifications Page (/notifications)

- Full notification list with infinite scroll
- Filter by type, read/unread
- Mark all as read
- Click → navigate to relevant resource
- Settings link → notification preferences

---

## 7. API Contracts

### 7.1 Policy CRUD

| Method | Endpoint                    | Description                                |
|--------|-----------------------------|--------------------------------------------|
| GET    | `/api/v1/policies`          | List policies (filtered by dept for non-admins) |
| POST   | `/api/v1/policies`          | Create policy                              |
| GET    | `/api/v1/policies/[id]`     | Get policy with documents                  |
| PATCH  | `/api/v1/policies/[id]`     | Update policy metadata                     |
| DELETE | `/api/v1/policies/[id]`     | Soft delete / retire policy                |

### 7.2 Policy Documents

| Method | Endpoint                               | Description                        |
|--------|----------------------------------------|------------------------------------|
| GET    | `/api/v1/policies/[id]/documents`      | List documents in policy           |
| POST   | `/api/v1/policies/[id]/documents`      | Add document to policy (create new or link existing) |
| PATCH  | `/api/v1/policies/[id]/documents/[docId]` | Update document role/order      |
| DELETE | `/api/v1/policies/[id]/documents/[docId]` | Remove document from policy     |

### 7.3 Policy Lifecycle

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| POST   | `/api/v1/policies/[id]/submit-review`     | Submit for review    |
| POST   | `/api/v1/policies/[id]/approve`           | Approve policy       |
| POST   | `/api/v1/policies/[id]/request-changes`   | Request changes (back to draft) |
| POST   | `/api/v1/policies/[id]/publish`           | Publish policy       |
| POST   | `/api/v1/policies/[id]/retire`            | Retire policy        |

### 7.4 Reviews

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/policies/[id]/reviews`           | List reviews for policy |
| POST   | `/api/v1/policies/[id]/reviews`           | Create review        |
| PATCH  | `/api/v1/reviews/[id]`                    | Update review status |
| GET    | `/api/v1/reviews/[id]/comments`           | List comments        |
| POST   | `/api/v1/reviews/[id]/comments`           | Add comment          |
| PATCH  | `/api/v1/reviews/[id]/comments/[cid]`     | Resolve comment      |

### 7.5 Change Detection

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/changes`                         | List change events   |
| POST   | `/api/v1/changes`                         | Manually log a change |
| GET    | `/api/v1/changes/[id]`                    | Get change with impacts |
| PATCH  | `/api/v1/changes/[id]`                    | Acknowledge/dismiss  |
| GET    | `/api/v1/changes/[id]/impacts`            | List affected policies |
| PATCH  | `/api/v1/changes/[id]/impacts/[iid]`      | Take action on impact |

### 7.6 Change Sources (admin)

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/monitor/sources`                 | List change sources  |
| POST   | `/api/v1/monitor/sources`                 | Add source           |
| PATCH  | `/api/v1/monitor/sources/[id]`            | Update source config |
| DELETE | `/api/v1/monitor/sources/[id]`            | Remove source        |
| POST   | `/api/v1/monitor/sources/[id]/scan`       | Trigger manual scan  |

### 7.7 Compliance

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/compliance/coverage`             | Coverage map data    |
| GET    | `/api/v1/compliance/gaps`                 | Gap analysis         |
| GET    | `/api/v1/compliance/score`                | Overall compliance score |

### 7.8 Notifications

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/notifications`                   | List notifications (paginated) |
| PATCH  | `/api/v1/notifications/[id]/read`         | Mark as read         |
| POST   | `/api/v1/notifications/mark-all-read`     | Mark all as read     |
| GET    | `/api/v1/notifications/preferences`       | Get preferences      |
| PUT    | `/api/v1/notifications/preferences`       | Update preferences   |

### 7.9 Departments (admin)

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/departments`                     | List departments     |
| POST   | `/api/v1/departments`                     | Create department    |
| PATCH  | `/api/v1/departments/[id]`                | Update department    |
| DELETE | `/api/v1/departments/[id]`                | Delete department (only if no policies) |
| GET    | `/api/v1/departments/[id]/members`        | List department members |
| POST   | `/api/v1/departments/[id]/members`        | Add user to department |
| DELETE | `/api/v1/departments/[id]/members/[uid]`  | Remove user from department |

### 7.10 Audit

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| GET    | `/api/v1/audit`                           | List audit events (admin only) |
| GET    | `/api/v1/policies/[id]/audit`             | Audit trail for specific policy |

### 7.11 Generation Engine Interface (consumed by UX, implemented by gen team)

| Method | Endpoint                                  | Description          |
|--------|-------------------------------------------|----------------------|
| POST   | `/api/v1/policies/generate`               | Generate policy batch from wizard |
| POST   | `/api/v1/policies/[id]/regenerate`        | Regenerate specific policy |
| POST   | `/api/v1/policies/[id]/auto-update`       | Auto-update based on change events |
| GET    | `/api/v1/jobs/[id]/stream`                | SSE progress stream  |

---

## 8. File Structure

```
src/app/(app)/
  policies/
    page.tsx                    — Policy dashboard
    list/page.tsx               — Policy list
    new/
      phase-1/page.tsx          — Wizard: Org profile
      phase-2/page.tsx          — Wizard: Compliance frameworks
      phase-3/page.tsx          — Wizard: Scope & domains
      phase-4/page.tsx          — Wizard: Technology (conditional)
      phase-5/page.tsx          — Wizard: People (conditional)
      phase-6/page.tsx          — Wizard: Review & generate
    [policyId]/
      page.tsx                  — Policy detail (tabbed)
      history/page.tsx          — Version history
  monitor/
    page.tsx                    — Change feed
    alerts/page.tsx             — Active alerts
    settings/page.tsx           — Source configuration
  compliance/
    page.tsx                    — Coverage dashboard
    gaps/page.tsx               — Gap analysis
  notifications/
    page.tsx                    — Full notification center

src/components/
  policies/
    policy-dashboard.tsx
    policy-list.tsx
    policy-card.tsx
    policy-detail-header.tsx
    policy-documents-tab.tsx
    policy-reviews-tab.tsx
    policy-changes-tab.tsx
    policy-audit-tab.tsx
    lifecycle-bar.tsx
    wizard/
      wizard-progress.tsx
  monitor/
    change-feed.tsx
    change-card.tsx
    change-detail.tsx
    impact-card.tsx
    source-config.tsx
    manual-change-form.tsx
  compliance/
    coverage-map.tsx
    gap-list.tsx
    compliance-score.tsx
  reviews/
    review-panel.tsx
    review-comment.tsx
    diff-viewer.tsx
    approval-actions.tsx
  notifications/
    notification-bell.tsx
    notification-list.tsx
    notification-card.tsx
    notification-preferences.tsx
  dashboard/                    — extend existing
    policy-health-widget.tsx
    upcoming-reviews-widget.tsx
    recent-changes-widget.tsx
    department-overview-widget.tsx
  editor/dockview/              — extend existing
    policy-context-widget.tsx
    compliance-mapping-widget.tsx
    change-alerts-widget.tsx
    review-comments-widget.tsx

src/lib/
  stores/
    policy-store.ts             — Zustand store for policy state
    notification-store.ts       — Zustand store for notifications
  types/
    policy.ts                   — Policy, PolicyDocument, PolicyReview types
    change.ts                   — ChangeEvent, ChangeImpact, ChangeSource types
    notification.ts             — Notification, NotificationPreference types
    compliance.ts               — CoverageMap, GapAnalysis types
  constants/
    policy-domains.ts           — Available domains with descriptions
    compliance-frameworks.ts    — Framework definitions with requirement lists
    notification-types.ts       — Notification type definitions
```

---

## 9. Implementation Phases

### Phase 1: Foundation — Data Model & Navigation

- Supabase migration for new tables (departments, policies, policy_documents, etc.)
- RLS policies for all new tables
- Update sidebar with new navigation items
- Create empty page shells for all new routes
- TypeScript types for all new entities
- Zustand stores for policy and notification state

### Phase 2: Policy CRUD & Dashboard

- Policy dashboard page with stat cards
- Policy list page with filters and sorting
- Policy detail page (overview + documents tabs)
- Policy CRUD API routes
- Department management (admin settings)
- Lifecycle bar component

### Phase 3: Policy Wizard

- 6-step wizard with conditional steps
- Policy profile storage
- Domain selection with presets
- Integration point for generation engine (stub with mock data initially)

### Phase 4: Review Workflow

- Review request and assignment flow
- Review comments (per-section)
- Diff viewer for version comparison
- Approval/rejection actions
- Status transitions with audit logging

### Phase 5: Notifications

- Notification bell component in top nav
- Notification center page
- Notification preferences page
- Email notification service (background job)
- Notification creation triggers in all relevant actions

### Phase 6: Change Detection

- Change sources configuration page
- Manual change entry form
- Change feed timeline
- Impact assessment display
- Alert action buttons (dismiss, request review, auto-update stub)

### Phase 7: Compliance Dashboard

- Coverage map visualization
- Gap analysis
- Compliance scoring
- Framework requirement definitions

### Phase 8: Editor Integration

- Policy context widget for dockview
- Compliance mapping widget
- Change alerts widget
- Review comments widget

### Phase 9: Audit Trail

- Audit logging middleware (auto-log all policy/review mutations)
- Audit trail page (admin)
- Per-policy audit tab

### Phase 10: Generation Engine Integration

- Wire policy wizard → generation API
- SSE streaming for generation progress
- Auto-update flow (change → regeneration)
- Review feedback → regeneration

---

## 10. Open Questions (for team discussion)

1. **Policy versioning** — When a policy is updated and re-published, should it create a full snapshot (all documents frozen at that point), or just increment the version number?
2. **Cross-department policies** — Can a policy span multiple departments, or is it always owned by exactly one?
3. **Approval chains** — Is single-reviewer approval sufficient, or do some policies need multi-step approval (e.g., dept head → legal → admin)?
4. **Template marketplace** — Should policy domain templates be org-specific only, or shared across the platform (system templates)?
5. **External integrations** — Beyond email, are Slack/Teams integrations needed for notifications in v1?
6. **Offline/export** — Should the system generate a "compliance pack" PDF that includes all policies for auditors?
7. **Generation engine timeline** — When will the generation engine team deliver the API endpoints? This determines when Phases 3 and 10 can fully connect.

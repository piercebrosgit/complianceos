# Documentor User Guide

## Table of Contents

1. [Introduction](#1-introduction)
2. [Getting Started](#2-getting-started)
   - 2.1 [System Requirements](#21-system-requirements)
   - 2.2 [Installation & Setup](#22-installation--setup)
   - 2.3 [Environment Variables](#23-environment-variables)
   - 2.4 [Running the Application](#24-running-the-application)
3. [Authentication](#3-authentication)
   - 3.1 [Signing Up](#31-signing-up)
   - 3.2 [Signing In](#32-signing-in)
   - 3.3 [Password Recovery](#33-password-recovery)
   - 3.4 [Accepting Organization Invitations](#34-accepting-organization-invitations)
4. [Navigation Overview](#4-navigation-overview)
   - 4.1 [Top Navigation Bar](#41-top-navigation-bar)
   - 4.2 [Left Sidebar](#42-left-sidebar)
   - 4.3 [Breadcrumbs](#43-breadcrumbs)
   - 4.4 [Mobile Navigation](#44-mobile-navigation)
5. [Dashboard](#5-dashboard)
   - 5.1 [Quick Create](#51-quick-create)
   - 5.2 [Editor Shortcut](#52-editor-shortcut)
   - 5.3 [Reports Widget](#53-reports-widget)
   - 5.4 [Usage Monitor](#54-usage-monitor)
   - 5.5 [Recent Documents](#55-recent-documents)
   - 5.6 [Activity Feed](#56-activity-feed)
   - 5.7 [Policy Health](#57-policy-health)
   - 5.8 [Upcoming Reviews](#58-upcoming-reviews)
   - 5.9 [Recent Changes](#59-recent-changes)
   - 5.10 [Department Overview](#510-department-overview)
6. [Document Management](#6-document-management)
   - 6.1 [Documents List](#61-documents-list)
   - 6.2 [Creating a New Document (3-Phase Wizard)](#62-creating-a-new-document-3-phase-wizard)
   - 6.3 [Importing Documents](#63-importing-documents)
   - 6.4 [Deleting Documents](#64-deleting-documents)
7. [Document Editor](#7-document-editor)
   - 7.1 [Dockview Panel Layout](#71-dockview-panel-layout)
   - 7.2 [Editor Toolbar](#72-editor-toolbar)
   - 7.3 [Rich Text Editing](#73-rich-text-editing)
   - 7.4 [Slash Commands](#74-slash-commands)
   - 7.5 [Source View Mode](#75-source-view-mode)
   - 7.6 [Side-by-Side Mode](#76-side-by-side-mode)
   - 7.7 [Outline Panel](#77-outline-panel)
   - 7.8 [Validation Panel](#78-validation-panel)
   - 7.9 [AI Assist Panel](#79-ai-assist-panel)
   - 7.10 [Jobs Panel](#710-jobs-panel)
   - 7.11 [Policy Context Widget](#711-policy-context-widget)
   - 7.12 [Compliance Mapping Widget](#712-compliance-mapping-widget)
   - 7.13 [Change Alerts Widget](#713-change-alerts-widget)
   - 7.14 [Review Comments Widget](#714-review-comments-widget)
   - 7.15 [Version History](#715-version-history)
   - 7.16 [Saving Documents](#716-saving-documents)
   - 7.17 [Exporting Documents](#717-exporting-documents)
   - 7.18 [Layout Presets & Custom Layouts](#718-layout-presets--custom-layouts)
8. [Validation Reports](#8-validation-reports)
9. [Policy Management](#9-policy-management)
   - 9.1 [Policy Dashboard](#91-policy-dashboard)
   - 9.2 [Creating Policies (6-Phase Wizard)](#92-creating-policies-6-phase-wizard)
   - 9.3 [Policy Detail Page](#93-policy-detail-page)
   - 9.4 [Policy Lifecycle Actions](#94-policy-lifecycle-actions)
10. [Compliance Dashboard](#10-compliance-dashboard)
    - 10.1 [Compliance Score](#101-compliance-score)
    - 10.2 [Coverage Map](#102-coverage-map)
    - 10.3 [Gap Analysis](#103-gap-analysis)
11. [Change Monitor](#11-change-monitor)
    - 11.1 [Change Feed](#111-change-feed)
    - 11.2 [Logging Manual Changes](#112-logging-manual-changes)
    - 11.3 [Active Alerts](#113-active-alerts)
    - 11.4 [Monitor Settings (Sources)](#114-monitor-settings-sources)
12. [Notifications](#12-notifications)
    - 12.1 [Notification Bell](#121-notification-bell)
    - 12.2 [Notifications Page](#122-notifications-page)
    - 12.3 [Notification Preferences](#123-notification-preferences)
13. [Settings](#13-settings)
    - 13.1 [API Keys](#131-api-keys)
    - 13.2 [Appearance](#132-appearance)
    - 13.3 [Organization Members](#133-organization-members)
    - 13.4 [Audit Trail](#134-audit-trail)
    - 13.5 [Debug Logs](#135-debug-logs)
14. [Theme & Appearance](#14-theme--appearance)
15. [Tips & Best Practices](#15-tips--best-practices)

---

## 1. Introduction

Documentor is an AI-powered enterprise document assembly and policy management platform. It enables organizations to create, validate, and manage documents and policies through an intelligent writing assistant, automated quality checks, compliance tracking, and change monitoring.

Key capabilities include:

- **AI-Powered Document Generation** -- Create structured documents using a guided wizard. The AI generates outlines, drafts sections, and performs continuity checks.
- **Rich Text Editor** -- A full-featured TipTap-based editor with formatting, tables, images, task lists, slash commands, and source view mode.
- **Dockable Widget Layout** -- A dockview-based panel system lets you arrange the editor, outline, validation, AI assist, and other widgets in customizable layouts.
- **Policy Lifecycle Management** -- A 6-phase wizard for creating organizational policies with compliance framework mapping, lifecycle tracking, and review scheduling.
- **Compliance Dashboard** -- Track compliance scores across frameworks, visualize coverage maps, and identify gaps.
- **Change Monitor** -- Track regulatory, legal, and organizational changes that may affect your policies.
- **Notifications** -- In-app and email notifications for policy reviews, changes, and compliance events.
- **Audit Trail** -- Full audit logging of all actions across the platform.
- **Document Validation** -- AI-powered validation with error, warning, and pass results at both document and section levels.
- **Import & Export** -- Import existing documents and export in multiple formats.

---

## 2. Getting Started

### 2.1 System Requirements

- **Node.js** 20 or later
- **npm** (included with Node.js)
- A **Supabase** project (for authentication and database)
- A **Google Gemini** API key (for AI features)
- Optionally, an **Inngest** account (for background job processing)

### 2.2 Installation & Setup

1. Clone the repository to your local machine.
2. Install dependencies:
   ```
   npm install
   ```
3. Copy the environment template:
   ```
   cp .env.example .env.local
   ```
4. Fill in the required environment variables in `.env.local` (see below).

### 2.3 Environment Variables

The following environment variables must be configured in `.env.local`:

| Variable | Description | Required |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL (from Supabase dashboard > Settings > API) | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only, never exposed to the client) | Yes |
| `GEMINI_API_KEY` | Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) | Yes |
| `INNGEST_EVENT_KEY` | Inngest event key for background jobs | Optional |
| `INNGEST_SIGNING_KEY` | Inngest signing key for request verification | Optional |
| `NEXT_PUBLIC_APP_URL` | Public-facing URL of the app (defaults to `http://localhost:3000`) | Optional |

### 2.4 Running the Application

| Command | Description |
|---|---|
| `npm run dev` | Start the development server (Turbopack) |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run all tests |
| `npm run test:unit` | Run unit tests only |
| `npm run test:integration` | Run integration tests only |
| `npm run test:e2e` | Run Playwright end-to-end tests |

After running `npm run dev`, open your browser to `http://localhost:3000`. You will see the marketing landing page. Navigate to `/login` to sign in, or `/signup` to create an account.

---

## 3. Authentication

### 3.1 Signing Up

1. Navigate to `/signup`.
2. You will see the Documentor logo and the heading "Create your account."
3. You can sign up using one of three OAuth providers:
   - **Continue with Google**
   - **Continue with GitHub**
   - **Continue with Microsoft**
4. Alternatively, fill in the email/password form:
   - **Display Name** -- Your name as shown to other users.
   - **Email** -- Your email address.
   - **Password** -- Minimum 8 characters.
5. Click "Create account."
6. If email confirmation is required, you will see a message: "Check your email for a confirmation link." Click the link in your email to verify.
7. After verification, you are redirected to the Dashboard.

### 3.2 Signing In

1. Navigate to `/login`.
2. Choose an OAuth provider (Google, GitHub, or Microsoft) or enter your email and password.
3. Click "Sign in."
4. On success, you are redirected to the Dashboard.

**Tip:** If you forget your password, click the "Forgot password?" link next to the password field.

### 3.3 Password Recovery

1. Navigate to `/forgot-password` (or click the link from the login page).
2. Enter your email address.
3. Click "Send reset link."
4. Check your inbox for a password reset email. Click the link to set a new password.
5. After resetting, you are redirected to the Settings page.

### 3.4 Accepting Organization Invitations

If you receive an invitation to join an organization:

1. Click the invitation link. It navigates to `/accept-invite?token=...`.
2. If you are not signed in, you will be redirected to the signup page with the invitation token preserved.
3. If you are signed in, the system automatically:
   - Looks up the invitation.
   - Validates the token has not expired or been used.
   - Adds you to the organization with the assigned role (owner, admin, editor, or viewer).
4. On success, you see "You have successfully joined the organization!" with a button to go to the Dashboard.

---

## 4. Navigation Overview

### 4.1 Top Navigation Bar

The top navigation bar spans the full width of the application and includes:

- **Documentor Logo** (left) -- The app name and icon.
- **Breadcrumbs** (center, desktop only) -- Shows your current location in the app hierarchy (e.g., Dashboard > Documents > Document Title).
- **Theme Toggle** (right) -- A sun/moon icon button. Click to choose between Light, Dark, or System theme.
- **Notification Bell** (right) -- Shows unread notification count. Click to open a popover with your latest notifications.
- **User Menu** (right) -- An avatar button. Click to access Profile, Settings, or Log Out.

### 4.2 Left Sidebar

The left sidebar provides primary navigation. It can be collapsed or expanded using the toggle button at the bottom. The navigation items are:

| Icon | Label | Path | Description |
|---|---|---|---|
| LayoutDashboard | Dashboard | `/dashboard` | Main overview dashboard |
| FolderOpen | Projects | `/projects` | Project management |
| FolderOpen | Documents | `/documents` | Document library |
| FileText | New Document | `/documents/new/phase-1` | Document creation wizard |
| PenLine | Document Editor | `/documents/[id]` | Opens the current document in the editor (with a document switcher popover) |
| Shield | Policies | `/policies` | Policy management |
| ClipboardCheck | Compliance | `/compliance` | Compliance dashboard |
| Radar | Change Monitor | `/monitor` | Regulatory and organizational change tracking |
| BookTemplate | Templates | `/templates` | Document templates |
| Settings | Settings | `/settings` | Application settings |
| HelpCircle | Help | `/help` | Help and documentation |

**Document Switcher:** When you are on a document editor page, the "Document Editor" sidebar item includes a small chevron button. Clicking it opens a popover that lets you search and quickly switch between documents without leaving the editor.

**Layout & Widget Manager:** When you are on a document editor page, a "Layout" section appears below the Document Editor link. This section allows you to switch layout presets and toggle individual editor widgets (see Section 7.18).

### 4.3 Breadcrumbs

On desktop, breadcrumbs appear in the center of the top navigation bar. They display the hierarchical path to your current page, with the document title shown when you are editing a specific document.

### 4.4 Mobile Navigation

On mobile devices (screen width below the `md` breakpoint):

- The left sidebar is hidden by default.
- A hamburger menu button appears in the top navigation bar.
- Tapping the hamburger button opens the sidebar as a slide-out sheet overlay.
- The sidebar auto-closes when you select a navigation item.

---

## 5. Dashboard

The Dashboard (`/dashboard`) is your home base. It displays a grid of widgets providing an at-a-glance overview of your documents, policies, and activity.

### 5.1 Quick Create

A card with four quick-launch buttons for creating new documents:

- **Report** -- Business Report
- **PRD** -- Product Requirements Document
- **Book** -- Book-length document
- **Research** -- Research paper

Clicking any button navigates to the document creation wizard with the type pre-selected.

### 5.2 Editor Shortcut

A card that lets you quickly jump into the document editor:

1. Select a document from the dropdown list.
2. Click "Open Editor" to navigate directly to that document's editor.
3. An "Import" button is also available to import a document file.

### 5.3 Reports Widget

Displays saved validation reports for your documents:

1. Select a document from the dropdown.
2. The widget shows the 3 most recent validation reports with error, warning, and pass counts.
3. Click "View Reports" to see the full report history for that document.

### 5.4 Usage Monitor

A tall card spanning two rows that displays AI and service usage statistics:

- **Token Budget** -- A progress bar showing how many AI tokens you have used out of your limit (100,000 tokens), filterable by period (Today, This Week, This Month, All Time).
- **External Services** -- Expandable cards for each service (Gemini, Inngest) showing total calls, tokens used, last used time, and per-operation breakdowns (plan document, draft section, continuity check, cross-doc review, etc.).
- **Summary Stats** -- Total documents created and sections generated.

### 5.5 Recent Documents

Lists your 5 most recently updated documents. Each entry shows:

- Document title
- Document type (e.g., Business Report, PRD)
- Status badge (draft, generating, review, complete)
- An "Uploaded" badge if the document was imported

Clicking a document takes you to its editor.

### 5.6 Activity Feed

A chronological feed of recent document activity, displayed as a timeline with brand-colored left borders. Each entry shows the document title, status message (e.g., "Created as draft", "Generation in progress", "Ready for review", "Completed"), and date.

### 5.7 Policy Health

A widget showing policy status distribution:

- Total policy count
- A colored bar chart showing the proportion of policies in each status (Draft, In Review, Approved, Published, Needs Update, Retired)
- Badge breakdown by status with counts

### 5.8 Upcoming Reviews

Lists policies with upcoming review dates (within the next 30 days), sorted by earliest review date. Each entry shows:

- Policy title
- Relative date (e.g., "In 3 days", "Tomorrow", "1 day overdue")
- An "Overdue" badge for past-due reviews

Clicking a policy takes you to its detail page.

### 5.9 Recent Changes

Shows the 5 most recent change events from the Change Monitor, with:

- Change title
- Relative timestamp
- Severity badge (critical, high, medium, low, informational)

Clicking an entry takes you to the Change Monitor page.

### 5.10 Department Overview

Displays a summary of policies grouped by department. Each department card shows:

- Department name
- Total policy count
- Status breakdown badges (Published, Approved, Draft, In Review, Needs Update, Retired)

---

## 6. Document Management

### 6.1 Documents List

Navigate to `/documents` to see all your documents.

**What you see:**
- A page header with the title "Documents" and two action buttons: "Import" and "New Document."
- A search bar to filter documents by title or type.
- A list of document cards, each showing:
  - Document icon and title
  - Document type label and last updated date
  - "Uploaded" badge (if imported)
  - Status badge (draft, generating, review, complete)
  - A delete button (trash icon) that appears on hover

**Searching:** Type in the search bar to filter documents by title or document type in real time.

**Deleting a document:**
1. Hover over a document to reveal the trash icon button.
2. Click the trash icon.
3. A confirmation dialog appears: "Delete [document title]? This cannot be undone."
4. Click "Delete" to confirm, or "Cancel" to abort.

### 6.2 Creating a New Document (3-Phase Wizard)

Click "New Document" from the Documents page or sidebar to start the creation wizard.

#### Phase 1: Choose Document Type & Template (`/documents/new/phase-1`)

1. **Select Document Type** -- Choose from available types (Business Report, PRD, Book, Research, Legal, Custom). A type can also be pre-selected via the Quick Create buttons on the Dashboard.
2. **Pick a Template** (optional) -- If templates are available for your chosen type, select one to pre-fill the document structure.
3. A progress bar shows you are on step 1 of 3.
4. Click "Continue" to proceed.

#### Phase 2: Document Details (`/documents/new/phase-2`)

1. **Basic Information:**
   - **Document Title** (required) -- Enter the name of your document.
   - **Description** -- A brief description of what the document should cover.
   - **Global Instructions** -- Custom instructions for the AI (tone, style, constraints).

2. **Context Sources** -- Click "Add Context" to open a drawer where you can provide additional context material (URLs, text snippets, etc.) that the AI will use when generating content.

3. **Guided Q&A** -- A set of questions specific to your document type appears. Required questions are tracked with a progress bar showing "X of Y required questions answered." Answer these to help the AI generate more accurate content.

4. A "Start Over" button in the top right lets you clear all answers and return to Phase 1.
5. Click "Continue" when all required questions are answered.

#### Phase 3: Review & Generate (`/documents/new/phase-3`)

1. The AI automatically generates an outline based on your answers and template selection. A loading spinner with "Generating your outline..." appears during this process.

2. **Review Facts** -- The AI extracts key facts from your answers. Review and edit these facts.

3. **Review Outline** -- The generated outline shows section titles, depths, and contracts (purpose, required terms, word count ranges). You can edit the outline.

4. **Document Title** -- Confirm or edit the title (the AI may suggest one).

5. **Regenerate Outline** -- Click "Regenerate Outline" if you want a fresh outline.

6. Click "Generate Document" to:
   - Create the document record
   - Save facts and outline sections
   - Trigger AI generation

7. You are redirected to the document editor where you can watch the generation progress.

### 6.3 Importing Documents

Click the "Import" button (available on the Documents page, Dashboard Editor Shortcut, or within the editor toolbar) to open the Import Dialog. Upload a document file to create a new document from its contents. After successful import, you are navigated to the imported document's editor.

### 6.4 Deleting Documents

Documents can be deleted from the Documents list page (see Section 6.1). The operation is permanent and cannot be undone.

---

## 7. Document Editor

The document editor (`/documents/[documentId]`) is the primary workspace for viewing and editing documents. It uses a dockview-based panel system that allows you to arrange widgets in a customizable layout.

### 7.1 Dockview Panel Layout

The editor uses dockview-react to provide a professional docking panel system. Panels can be:

- **Dragged and rearranged** by grabbing their tab headers
- **Resized** by dragging the borders between panels
- **Tabbed together** by dropping one panel onto another
- **Closed** (non-essential panels) by removing them from the widget manager

The default layout includes:

| Position | Panel | Description |
|---|---|---|
| Top | Toolbar | Formatting toolbar with all editor actions |
| Left | Outline | Document section outline with navigation |
| Center | Editor | The main rich text editing area |
| Right (tabbed) | Validation, AI Assist, Jobs | Three widgets sharing a tabbed container |

**On mobile devices**, a simplified fallback layout is used instead of the full dockview system.

### 7.2 Editor Toolbar

The toolbar provides a comprehensive set of formatting and action buttons:

**Text Formatting:**
- Bold, Italic, Underline, Strikethrough
- Font size selector (10px to 48px)
- Headings (H1, H2, H3)

**Alignment:**
- Align Left, Align Center, Align Right

**Lists:**
- Bullet List, Numbered List, Task List (checklists)

**Block Elements:**
- Blockquote, Code Block, Horizontal Rule

**Indentation:**
- Indent (sink list item), Outdent (lift list item)

**Colors:**
- Text Color -- A popover with 24 color presets plus a "Remove color" button
- Highlight Color -- A popover with 24 highlight color presets plus a "Remove highlight" button

**Script:**
- Superscript, Subscript

**Insert:**
- Insert Link -- Opens a dialog to enter a URL
- Insert Image -- Opens a dialog to enter an image URL
- Insert Table -- Inserts a 3x3 table with a header row

**History:**
- Undo, Redo

**Right-side Actions:**
- **Save** -- Saves the current document content
- **Validation** -- Toggles the validation panel
- **Version History** -- Opens the version history dialog
- **Source View** -- Toggles between rich text and raw markdown/source editing
- **Side by Side** -- Toggles side-by-side comparison mode
- **Import** -- Opens the import dialog
- **Export** -- Opens the export dialog
- **Status Badge** -- Shows "Editing", "Read Only", or "Generating" status

### 7.3 Rich Text Editing

The editor is built on TipTap (ProseMirror) with the following extensions:

- **StarterKit** -- Paragraphs, headings (6 levels), bold, italic, code, lists, blockquote, horizontal rule, hard break
- **Typography** -- Smart quotes, em dashes, ellipses
- **Underline** -- Underline formatting
- **Text Align** -- Left, center, right alignment for headings and paragraphs
- **Highlight** -- Multicolor text highlighting
- **Link** -- Clickable links with brand-colored styling
- **Image** -- Inline images from URLs
- **Table** -- Resizable tables with header rows
- **Task List / Task Item** -- Nested checklists
- **Text Style / Color** -- Custom text colors
- **Subscript / Superscript** -- Sub and superscript text
- **Font Size** -- Custom font sizing
- **Markdown** -- Bidirectional markdown conversion (paste markdown, export as markdown)

**Section IDs:** Heading elements in the editor are automatically tagged with `data-section-id` attributes matching the database section IDs. This enables section-level features like validation highlighting.

**Section Highlighting:** When you click a validation issue, the corresponding section heading or content block in the editor is highlighted with a yellow flash animation, scrolling it into view.

### 7.4 Slash Commands

Type `/` at the beginning of a line to open the slash command menu. A floating popup appears with filterable commands:

| Command | Description |
|---|---|
| Heading 1 | Large section heading |
| Heading 2 | Medium section heading |
| Heading 3 | Small section heading |
| Bullet List | Create an unordered list |
| Numbered List | Create an ordered list |
| Task List | Create a checklist |
| Quote | Add a blockquote |
| Code Block | Add a code block |
| Table | Insert a 3x3 table |
| Image | Insert an image from URL |
| Divider | Insert a horizontal line |

**Navigation:** Use arrow keys to navigate, Enter to select, Escape to close. You can also type to filter commands.

### 7.5 Source View Mode

Click the Source View button (code icon) in the toolbar to toggle between rich text and source editing modes:

- **Rich Text Mode** -- The default WYSIWYG editing experience.
- **Source Mode** -- A plain text editor showing the raw markdown content. You can edit the markdown directly. Changes sync back when you switch to rich text mode.

The AI Assist panel works in both modes -- in source mode, accepted suggestions replace the selected text in the markdown.

### 7.6 Side-by-Side Mode

Click the Side-by-Side button (columns icon) in the toolbar to enable comparison mode. This displays the current document content on the left and an AI-generated suggestion on the right, with Accept and Reject buttons.

### 7.7 Outline Panel

The outline panel displays the document's section structure as a navigable list. Each section shows its title and depth level. Click a section to scroll the editor to that section.

### 7.8 Validation Panel

The validation panel runs AI-powered quality checks on your document. It evaluates both document-level and per-section criteria, producing results categorized as:

- **Errors** -- Critical issues that must be fixed
- **Warnings** -- Issues that should be reviewed
- **Passes** -- Checks that passed successfully

Validation can be triggered automatically (via URL parameter `?validate=true`) or manually from the panel.

### 7.9 AI Assist Panel

The AI Assist panel provides inline AI editing capabilities:

1. **Select text** in the editor (or in source mode).
2. The panel shows the selected text with available actions:
   - **Rewrite** -- Rephrase the selected text
   - **Expand** -- Make the text longer and more detailed
   - **Shorten** -- Condense the text
   - **Fix Grammar** -- Correct grammar and spelling
   - **Custom Instruction** -- Enter any instruction (e.g., "Make it more formal", "Add examples", "Convert to bullet points")
3. The AI generates a suggestion displayed in the panel.
4. Click **Accept** to replace the selected text with the suggestion, or **Reject** to discard it.

### 7.10 Jobs Panel

The Jobs panel shows the status of background generation tasks for the current document. When document generation is in progress, this panel automatically activates and displays real-time progress updates.

### 7.11 Policy Context Widget

An optional dockview widget that displays policy context for the current document:

- Shows which policy this document belongs to (title, status, lifecycle bar)
- Lists other documents in the same policy
- Links to the policy detail page
- If the document is not linked to any policy, shows a message with a link to the Policies page

### 7.12 Compliance Mapping Widget

An optional widget that shows compliance frameworks applicable to the parent policy:

- Displays each framework's label and description
- Highlights the policy's domain with a brand-colored badge
- If no policy is linked, shows a prompt to link the document to a policy

### 7.13 Change Alerts Widget

An optional widget displaying unresolved change events that affect the parent policy:

- Shows changes with severity badges, titles, summaries, and detection dates
- Links to the Change Monitor for full details
- If no changes, shows "No change alerts"

### 7.14 Review Comments Widget

An optional widget for viewing review comments on the current document:

- Shows comments from the active review cycle
- Displays author, content, and resolved/open status
- If no active review, shows "No active review"

### 7.15 Version History

Click the Version History button (clock icon) in the toolbar to open the Version History dialog:

1. A list of document sections appears as selectable buttons.
2. Click a section to view its version history.
3. Each version entry shows:
   - Version number
   - Creation timestamp
   - Edit source (e.g., "manual", "ai_generated")
   - Whether the version has been superseded

### 7.16 Saving Documents

Click the Save button (disk icon) in the toolbar to save all changes. The button shows three states:

- **Disk icon** -- Ready to save
- **Spinning loader** -- Save in progress
- **Green checkmark** -- Save successful (returns to disk icon after 2 seconds)

Saving extracts content from each section in the editor and sends it to the server.

### 7.17 Exporting Documents

Click the Export button in the toolbar to open the Export Dialog. Export your document in various formats (the dialog provides format options and configuration).

### 7.18 Layout Presets & Custom Layouts

The Layout section in the left sidebar (visible when editing a document) provides:

**Built-in Presets:**

| Preset | Description |
|---|---|
| Default Layout | Toolbar (top), Outline (left), Editor (center), Validation + AI Assist + Jobs tabbed (right) |
| Writing Mode | Toolbar (top), Editor (full width) -- distraction-free writing |
| Review Mode | Toolbar (top), Outline (left), Editor (center), AI Assist (right) |
| Validation Mode | Toolbar (top), Outline (left), Editor (center), Validation (right), Jobs (below right) |

**Widget Manager:** Toggle individual widgets on or off using checkboxes:

- Outline
- Validation
- AI Assist
- Jobs
- Policy (Policy Context)
- Compliance (Compliance Mapping)
- Changes (Change Alerts)
- Comments (Review Comments)

Note: The Toolbar and Editor widgets are always visible and cannot be toggled off.

**Custom Presets:**
1. Arrange the layout to your liking by dragging panels and toggling widgets.
2. Click "Save Current..." in the Layout section.
3. Enter a name for your preset in the dialog.
4. Click "Save."
5. Your custom preset appears in the presets list and can be loaded or deleted at any time.

Custom presets are stored in your browser's localStorage.

---

## 8. Validation Reports

Navigate to `/documents/[documentId]/reports` to view saved validation report history for a document.

**What you see:**
- A page header with "Validation Reports" and a back button to return to the editor.
- A list of expandable report cards. Each card shows:
  - Report name or timestamp
  - Time ago and number of checks run
  - Error, warning, and pass count badges
- Click a report card to expand it and see detailed results:
  - **Document-Level** results -- Checks applied to the entire document (e.g., overall structure, completeness)
  - **Per-Section** results -- Expandable sections showing individual checks for each document section

Navigating to `/documents/[documentId]/validate` automatically redirects to the editor with validation auto-run enabled.

---

## 9. Policy Management

### 9.1 Policy Dashboard

Navigate to `/policies` to see the Policy Dashboard.

**Stat Cards:** Five summary cards across the top:
- **Total** -- Total number of policies
- **Published** -- Policies in published status
- **Needs Update** -- Policies flagged for updates
- **In Review** -- Policies currently being reviewed
- **Overdue** -- Policies past their review date

**Quick Actions:**
- **Create Policy** -- Navigate to the policy creation wizard
- **Compliance Check** -- Navigate to the Compliance dashboard
- **Log Change** -- Navigate to the Change Monitor

**Recent Policies:** A grid of policy cards showing the 6 most recent policies. Click "View all" to see the full list.

### 9.2 Creating Policies (6-Phase Wizard)

Click "Create Policy" to start the 6-phase policy creation wizard. Progress is tracked by a visual step indicator at the top of each phase. All wizard data is persisted in localStorage, so you can navigate between phases without losing your inputs.

#### Phase 1: Organization Profile (`/policies/new/phase-1`)

Fill in your organization details:

- **Company Name** (required)
- **Industry** (required) -- Select from: Technology, Healthcare, Finance & Banking, Insurance, Government, Education, Manufacturing, Retail & E-commerce, Energy & Utilities, Telecommunications, Legal Services, Consulting, Non-profit, Other
- **Employee Count** (required) -- Select from: 1-50, 51-200, 201-1000, 1000+
- **Countries of Operation** (required) -- Comma-separated list
- **Website** (optional)

#### Phase 2: Compliance & Regulatory (`/policies/new/phase-2`)

Select the compliance frameworks your organization needs to adhere to. Each framework shows:
- A checkbox for selection
- Framework name and description

Available frameworks include ISO 27001, SOC 2, GDPR, HIPAA, PCI DSS, NIST CSF, and more.

#### Phase 3: Scope & Context (`/policies/new/phase-3`)

- **Department** -- The department that will own the policies
- **Quick Presets** -- Pre-configured domain selections for common scenarios (ISO 27001 Core, Full ISMS, Privacy Focus, HR Essentials)
- **Policy Domains** -- Select individual policy domains using pill buttons. At least one domain must be selected.

#### Phase 4: Technology & Infrastructure (`/policies/new/phase-4`)

This phase is most relevant for security and IT-related policies:

- **Cloud Providers** -- Select from AWS, Azure, GCP, Other
- **Infrastructure Type** -- Cloud, Hybrid, or On-Premises
- **Key Systems** -- List critical business systems (e.g., ERP, CRM, HRIS)
- **Encryption Standards** -- Current or required standards (e.g., AES-256, TLS 1.3)

#### Phase 5: People & Processes (`/policies/new/phase-5`)

- **Security/Compliance Team Size** -- Number of team members
- **Key Roles** -- List key security and compliance roles (e.g., CISO, DPO, Compliance Officer)
- **Existing Procedures** -- Brief summary of current procedures
- **Training Requirements** -- Training programs to address in policies

#### Phase 6: Review & Generate (`/policies/new/phase-6`)

This phase presents a comprehensive review of all inputs:

1. **Organization Summary** -- Company name, industry, employees, countries, website
2. **Compliance Frameworks** -- Badges for each selected framework
3. **Technology & People** -- Cloud providers, infrastructure type, team size
4. **Assign Department** -- Select a department from the dropdown (departments must exist in the system)
5. **Policies to Create** -- Lists each policy to be generated with its domain and applicable compliance frameworks

Click "Generate X Policies" to create all policies. The system creates one policy per selected domain, linking the relevant compliance frameworks and organization profile data.

After generation, you see a results summary with:
- Successfully created policies (with "View" links)
- Any failed policies with error messages
- Options to "Start Over" or "View All Policies"

### 9.3 Policy Detail Page

Navigate to `/policies/[policyId]` to view a specific policy.

**Header Section:**
- Policy title
- Domain badge, department badge, and compliance framework badges
- Lifecycle action buttons (context-dependent, see Section 9.4)
- Lifecycle status bar (visual indicator of current status in the policy lifecycle)
- Metadata: Owner avatar and name, version number, last reviewed date, next review date

**Tab Navigation:**

| Tab | Content |
|---|---|
| Overview | Policy description, domain, department, version number, review cycle (in days) |
| Documents | Documents linked to this policy with type badges, status, add/link capabilities |
| Reviews | Review history with status badges, reviewer info, and comments |
| Changes | Change events affecting this policy with severity and impact assessments |
| Audit | Audit trail entries for this policy |

### 9.4 Policy Lifecycle Actions

The available actions change based on the policy's current status:

| Current Status | Available Actions |
|---|---|
| Draft | Submit for Review |
| In Review | Approve, Request Changes |
| Approved | Publish |
| Published | Retire |
| Needs Update | Submit for Review |
| Any (except Retired) | Retire |

These actions appear as buttons in the policy detail header.

---

## 10. Compliance Dashboard

### 10.1 Compliance Score

Navigate to `/compliance` to see the Compliance Dashboard.

At the top, a large card displays the **Overall Compliance Score** as a percentage with a progress bar. Below it, a grid of smaller cards shows per-framework scores (e.g., SOC 2: 85%, ISO 27001: 72%).

### 10.2 Coverage Map

Below the score cards, a **Coverage Map** table displays a matrix of policy domains (rows) versus compliance frameworks (columns). Each cell shows a colored indicator:

| Indicator | Color | Meaning |
|---|---|---|
| OK | Green | Covered -- An active policy exists |
| ! | Yellow | Stale -- A policy exists but may be outdated |
| X | Red | Missing -- No policy covers this requirement |
| - | Gray | Not Applicable -- This framework does not require this domain |

### 10.3 Gap Analysis

Navigate to `/compliance/gaps` to see the Gap Analysis page.

Compliance gaps are grouped by framework. Each gap entry shows:
- The domain with missing coverage
- A description of what is needed
- A "Create Policy" button that navigates directly to the policy creation wizard with the domain pre-selected

If no gaps are found, the page displays: "No compliance gaps found. Great job!"

---

## 11. Change Monitor

### 11.1 Change Feed

Navigate to `/monitor` to access the Change Monitor. The default tab is "Change Feed."

Each change event is displayed as a card showing:
- **Title** with an alert icon
- **Severity badge** -- Critical (red), High (yellow), Medium (blue), Low (gray), Informational (gray)
- **Status badge** -- New (blue), Acknowledged (gray), In Progress (yellow), Resolved (green), Dismissed (gray)
- **Summary** -- Detailed description of the change
- **Event type badge** and affected domain badges
- **Detected timestamp**
- **Actions** (for "New" events):
  - **Acknowledge** -- Mark as seen
  - **Dismiss** -- Mark as not relevant

A search bar at the top lets you filter changes by title.

### 11.2 Logging Manual Changes

Switch to the "Log Change" tab to manually record an internal or external change.

**Form fields:**
- **Title** (required) -- Brief description
- **Event Type** -- Regulatory Update, Legal Change, Industry Standard, Internal Change, Vendor Change, or Org Restructure
- **Severity** -- Critical, High, Medium, Low, or Informational
- **Summary** (optional) -- Detailed description
- **Affected Policy Domains** (required, at least one) -- Select using pill buttons

Click "Log Change" to create the event. It will appear in the Change Feed.

### 11.3 Active Alerts

Navigate to `/monitor/alerts` to see only active change alerts that require action.

### 11.4 Monitor Settings (Sources)

Navigate to `/monitor/settings` to configure change detection sources.

**What you see:**
- A grid of source cards, each showing:
  - Source name and type badge (Regulatory Feed, News API, Legal Database, Internal, Manual)
  - Active/Inactive status badge
  - Monitored domain badges
  - Scan frequency and last scanned timestamp
  - Action buttons: Edit, Scan Now, Delete

**Adding a Source:**
1. Click "Add Source."
2. Fill in:
   - **Name** -- A descriptive name
   - **Source Type** -- Select from Regulatory Feed, News API, Legal Database, Internal, Manual
   - **Scan Frequency** -- Hourly, Daily, Weekly, or Manual
   - **Monitored Domains** -- Select which policy domains this source covers
   - **Active** -- Toggle switch to enable/disable
3. Click "Create Source."

**Editing a Source:** Click "Edit" on a source card to modify its settings.

**Scanning:** Click "Scan Now" to trigger an immediate scan of a source.

**Deleting:** Click the trash icon on a source card, then confirm in the dialog.

---

## 12. Notifications

### 12.1 Notification Bell

The notification bell in the top navigation bar shows your unread notification count (up to "9+"). Click it to open a popover showing your 10 most recent notifications.

Each notification shows:
- An unread indicator (blue dot) for unread items
- Notification title (bold for unread)
- Message text (up to 2 lines)
- Timestamp
- A "Mark all read" button at the top

Clicking a notification marks it as read and navigates to the relevant resource:
- Policy notifications go to the policy detail page
- Document notifications go to the document editor
- Change event notifications go to the Change Monitor

If there are more than 10 notifications, a "View all notifications" link appears at the bottom.

### 12.2 Notifications Page

Navigate to `/notifications` to see all notifications in a full-page list. The interface is the same as the popover but without the 10-item limit.

### 12.3 Notification Preferences

Navigate to `/notifications/preferences` to control how and when you receive notifications.

For each notification type, you can configure:

| Setting | Description |
|---|---|
| In-App | Toggle in-app notification delivery on or off |
| Email | Toggle email notification delivery on or off |
| Email Frequency | Immediate, Daily Digest, or Weekly Digest (only active when email is enabled) |

Click "Save Preferences" to apply your changes.

---

## 13. Settings

Navigate to `/settings` to manage your account and application.

### 13.1 API Keys

The default tab. Configure API keys for external services used by Documentor (e.g., Gemini API key).

### 13.2 Appearance

Customize the visual appearance of the application. Theme settings (Light, Dark, System) are also accessible from the top navigation bar.

### 13.3 Organization Members

Manage organization membership:
- View current members and their roles
- Invite new members to join the organization

### 13.4 Audit Trail

Navigate to `/settings/audit` (or click "Audit Trail" from the Settings page).

The Audit Trail provides a complete log of all actions performed across your organization.

**Features:**
- **Filter by Resource Type** -- All types, Policy, Document, Section, Review, Change Event
- **Filter by Action** -- Text search for specific actions (e.g., "policy.created", "policy.approved")
- **Paginated Table** with columns:
  - Timestamp
  - User (display name or truncated user ID)
  - Action (color-coded badge: green for created/approved, blue for updated/status_changed, red for deleted/rejected, yellow for review)
  - Resource Type
  - Resource ID (clickable link for policies and documents)
  - Details (JSON data)
- **Pagination** -- Navigate between pages (50 entries per page)
- **Refresh** button to reload the latest events

### 13.5 Debug Logs

Navigate to `/settings/logs` (or click "Debug Logs" from the Settings page).

The Debug Logs page shows client-side log entries stored in your browser's localStorage (ring buffer of 500 entries).

**Features:**
- **Search** -- Filter logs by message or content
- **Level Filters** -- Checkboxes for debug, info, warn, error
- **Log Table** with columns: Timestamp, Level (color-coded badge), Message (with source), Data (JSON)
- **Refresh** button to reload
- **Clear All** button with confirmation dialog to permanently delete all log entries

Logs are displayed newest-first and are capped at a scrollable 600px height.

---

## 14. Theme & Appearance

Documentor supports three theme modes:

- **Light** -- Light background with dark text
- **Dark** -- Dark background with light text
- **System** -- Automatically matches your operating system preference

To change the theme:
1. Click the sun/moon icon in the top navigation bar.
2. Select Light, Dark, or System from the dropdown.

The application uses a semantic color system with CSS custom properties:
- `--brand` -- Primary brand color
- `--success` -- Success/positive indicators
- `--warning` -- Warning indicators
- `--destructive` -- Error/danger indicators

These colors automatically adapt between light and dark modes, so you do not need to worry about manual overrides.

---

## 15. Tips & Best Practices

**Document Creation:**
- Use the Guided Q&A in Phase 2 thoroughly. The more context you provide, the better the AI-generated outline and content will be.
- Review and edit the AI-generated outline in Phase 3 before generating. Adjust section titles, reorder sections, and refine contracts (purpose, required terms, word limits).
- Use Global Instructions to specify tone, style, audience, or constraints that should apply to the entire document.

**Editor Productivity:**
- Use **slash commands** (`/`) for quick insertion of headings, lists, tables, and other block elements.
- Switch to **Writing Mode** layout preset for distraction-free editing when you do not need the outline or validation panels.
- Use **Source View** to directly edit markdown when you need precise control over formatting.
- The **AI Assist** panel is powerful for iterative editing. Select text, try different actions (rewrite, expand, shorten), and use custom instructions for specific transformations.
- **Save frequently** using the Save button in the toolbar.

**Policy Management:**
- Complete all 6 phases of the policy wizard for the best results. The Technology & Infrastructure and People & Processes phases provide crucial context for generating relevant policies.
- Use **Quick Presets** in Phase 3 to quickly select common domain combinations.
- After creating policies, use the **Compliance Dashboard** to verify coverage and identify gaps.
- Set up **Change Monitor sources** to automatically detect regulatory changes that may affect your policies.

**Compliance:**
- Check the **Coverage Map** regularly to ensure no frameworks have missing or stale coverage.
- Use the **Gap Analysis** page to find and address compliance gaps. The "Create Policy" button next to each gap streamlines the remediation workflow.

**Organization:**
- Configure **Notification Preferences** early to control the volume and frequency of notifications.
- Review the **Audit Trail** periodically for security and compliance monitoring purposes.
- Use **Debug Logs** to troubleshoot issues. The logs capture client-side operations including API calls, editor events, and errors.

**Layout Customization:**
- Create and save **custom layout presets** for different workflows (e.g., one for writing, one for review, one for compliance mapping).
- Toggle individual widgets on and off from the Layout section in the sidebar. You do not need to use the full default layout if not all panels are relevant to your current task.

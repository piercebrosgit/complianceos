# Documentor - Product Overview & User Guide

**Version:** 0.1.0
**Last Updated:** February 2026

---

## Table of Contents

1. [What is Documentor?](#1-what-is-documentor)
2. [Key Features](#2-key-features)
3. [Getting Started](#3-getting-started)
4. [Dashboard](#4-dashboard)
5. [Creating a Document](#5-creating-a-document)
6. [Document Generation](#6-document-generation)
7. [The Document Editor](#7-the-document-editor)
8. [AI-Powered Editing](#8-ai-powered-editing)
9. [Validation & Quality Assurance](#9-validation--quality-assurance)
10. [Web Research](#10-web-research)
11. [Exporting Documents](#11-exporting-documents)
12. [Templates](#12-templates)
13. [Projects](#13-projects)
14. [Settings](#14-settings)
15. [Team Collaboration](#15-team-collaboration)
16. [Help & Support](#16-help--support)
17. [System Limits](#17-system-limits)
18. [FAQ](#18-faq)

---

## 1. What is Documentor?

Documentor is a web-based document assembly platform that uses AI to help you create long-form documents of any size -- from a 5-page business report to a 1,000+ page book. It works with Google's Gemini AI to generate, validate, and refine your content while maintaining consistency from the first page to the last.

### The Problem

When you ask an AI to write a long document, it inevitably loses track of what it said earlier. Names change, facts contradict each other, the tone drifts, and key details get forgotten. The longer the document, the worse it gets.

### The Solution

Documentor solves this by treating your document as a structured state machine rather than a single prompt. It:

- **Breaks your document into sections** with clear contracts (purpose, required terms, word limits)
- **Generates each section independently** with carefully assembled context about what came before
- **Validates every section** against 7 automated checks including an AI continuity review
- **Tracks everything** in a Document State Object (DSO) that records every term, entity, cross-reference, and style choice
- **Runs entirely server-side** so you can start generation, close your browser, and come back to a completed document

### Who Is It For?

- **Business professionals** creating reports, analyses, and strategic plans
- **Product teams** writing PRDs, specifications, and documentation
- **Authors** working on books, manuals, and comprehensive guides
- **Researchers** producing papers, case studies, and white papers
- **Legal teams** drafting contracts, policies, and compliance documents
- **Anyone** who needs to create structured, consistent, long-form content

---

## 2. Key Features

### Document Types

Documentor supports six built-in document types, each with tailored question banks and templates:

| Type | Best For |
|------|----------|
| **Business Report** | Annual reports, market analysis, strategic plans |
| **Product Requirements** | PRDs, feature specs, technical documentation |
| **Book / Long-Form** | Books, manuals, comprehensive guides |
| **Legal Document** | Contracts, policies, compliance documents |
| **Research Paper** | Academic papers, case studies, white papers |
| **Custom Document** | Any structure you define from scratch |

### Core Capabilities

- **3-Phase Creation Wizard**: Guided workflow from document type to generation
- **Conversational Q&A**: An AI assistant interviews you about your document in a natural chat interface (with optional form mode)
- **Speech-to-Text Input**: Dictate answers in the creation wizard using your browser's built-in speech recognition
- **AI-Powered Planning**: Automatically generates outline, facts, and chapter structure
- **Parallel Generation**: Chapters generate simultaneously for faster completion
- **7-Check Validation**: Automated quality assurance on every section
- **Live Web Research**: Real-time fact-finding via Tavily with source reliability scoring
- **Rich Text Editor**: Full-featured Tiptap editor with AI assistance
- **Documents List**: Browse, search, and manage all your documents in one place
- **Multiple Export Formats**: Markdown, PDF, and DOCX
- **Dark/Light/System Theme**: Comfortable viewing in any environment
- **Mobile Responsive**: Works on phone, tablet, and desktop
- **Background Processing**: Generation continues even when you close the browser
- **Session Handling**: Automatic redirect to login on session expiry, with return to your previous page

---

## 3. Getting Started

### Creating Your Account

1. Navigate to the Documentor login page
2. Choose your sign-up method:
   - **Email & Password**: Enter your email and create a password
   - **Google**: Sign in with your Google account
   - **GitHub**: Sign in with your GitHub account
   - **Microsoft**: Sign in with your Microsoft account
3. After sign-up, a personal organization is automatically created for you

### Initial Setup

After your first login, you'll want to configure your API keys:

1. Go to **Settings** from the left sidebar
2. Under **API Keys**, enter:
   - **Gemini API Key**: Required for AI generation and validation (get one at [Google AI Studio](https://aistudio.google.com/))
   - **Tavily API Key**: Required for web research features (get one at [Tavily](https://tavily.com/))
3. API keys are encrypted before storage -- only you can use them
4. Click **Save** to store your keys

### Choosing Your Theme

1. Go to **Settings** > **Appearance**
2. Select your preferred theme:
   - **Light**: Clean, bright interface
   - **Dark**: Easy on the eyes in low light
   - **System**: Automatically matches your device settings

### Session Handling

If your login session expires while you're working, the app automatically redirects you to the login page. After you log back in, you're returned to the page you were on -- no work is lost.

---

## 4. Dashboard

The dashboard is your home base. It displays customizable widgets that give you an overview of your work.

### Sidebar Navigation

The left sidebar provides quick access to the main areas of the app:

- **Dashboard** -- Your home page with widgets
- **Projects** -- Organize related documents into projects
- **Documents** -- Browse and manage all your documents (see below)
- **New Document** -- Start the creation wizard
- **Templates**, **Settings**, **Help** -- Additional tools

Breadcrumb links at the top of most pages let you navigate back. For example, clicking **Documents** in the breadcrumb takes you to the documents list, and clicking **New Document** takes you to Phase 1 of the creation wizard.

### Documents Page

The **Documents** page gives you a centralized view of every document you've created:

- **Search**: Filter your documents by title or document type using the search bar
- **Status badges**: Each document displays its current status -- **Draft**, **Generating**, **Review**, or **Complete**
- **Document type labels**: See at a glance what kind of document each entry is
- **Delete**: Hover over a document to reveal a delete button; a confirmation dialog prevents accidental deletion
- **New Document**: Click the **New Document** button at the top of the page to jump into the creation wizard

### Available Widgets

| Widget | What It Shows |
|--------|--------------|
| **Recent Documents** | Your latest documents with status indicators (Draft, Generating, Review, Complete) |
| **Activity Feed** | Recent actions across your organization |
| **Quick Create** | One-click buttons to start new documents |
| **Usage Statistics** | Token consumption and generation metrics |
| **Editor Shortcut** | Jump directly into your most recent document |
| **Validator Shortcut** | Quick access to validation reports |

### Customizing Your Dashboard

Widgets can be rearranged and configured to show the information most relevant to you. Your layout is saved per-user and persists across sessions.

---

## 5. Creating a Document

Document creation follows a guided 3-phase wizard that walks you through from concept to generation.

### Phase 1: Choose Type & Template

1. Click **New Document** from the dashboard or sidebar
2. **Select a document type** from the visual card grid:
   - Each card shows the type name, description, and icon
   - Click a card to select it
3. **Choose a template** (optional):
   - Browse available templates for your document type
   - Templates include pre-built outlines and section contracts
   - System templates are available by default
   - You can also start from scratch with a blank structure
4. Click **Next** to proceed to Phase 2

### Phase 2: Guided Q&A

This phase collects the information needed to plan your document. You can answer questions in two modes: **Conversation** (default) or **Form**.

#### Conversation Mode (Default)

Phase 2 opens in Conversation mode, where an AI assistant interviews you about your document in a natural chat interface:

1. **The AI asks questions one at a time.** Each question appears as a chat message. Simply type your answer and press **Enter** or click **Send**.
2. **Progress bar** at the top shows how many required questions you've answered out of the total.
3. **Answered-questions sidebar** on the right lists every question and indicates which ones you've completed, so you can track your progress at a glance.
4. **Select and multiselect questions** appear as clickable chips -- just click the options that apply instead of typing.
5. **Template suggestion**: After you've answered all required questions, the AI suggests a template that fits your responses. You can accept the suggestion, choose a different template, or skip templates entirely.
6. **Start Over**: Click the **Start Over** button to clear the entire conversation and begin the interview from scratch.

#### Speech-to-Text

In Conversation mode, you can dictate your answers instead of typing:

1. Click the **microphone button** next to the input box to enable voice input.
2. Speak your answer -- your words appear in the input box in real time.
3. When you click **Send** or press **Enter**, the text is submitted and the input box clears, but the **microphone stays active** so you can immediately speak your next answer.
4. Click the microphone button again to turn off voice input.

Speech-to-text uses the browser's built-in Web Speech API. It works in **Chrome**, **Edge**, and **Safari 14.1+**. No additional software or API keys are required.

#### Form Mode

If you prefer a traditional form layout, toggle to **Form** mode at any time using the mode switcher at the top of Phase 2:

1. **Answer guided questions** specific to your document type:
   - Questions are organized in expandable sections
   - Each question has a description explaining what information is needed
   - Fill in as much or as little as you want -- the AI can work with any level of detail
2. You can switch back to Conversation mode at any time without losing your answers.

#### Adding Context

In either mode, you can provide additional background material using the **Context Drawer**:

1. Click **Add Context** to open the slide-out drawer
2. **Upload Files** tab: Drag and drop PDFs, documents, or text files that provide background information
3. **Add URLs** tab: Paste URLs to web pages you want the AI to reference
4. **Custom Notes** tab: Type or paste any additional context, instructions, or constraints

Click **Next** to proceed to Phase 3.

### Phase 3: Review & Generate

Before generation begins, you can review and adjust the AI's plan.

1. **Review Facts**: A table of extracted facts and data points
   - Edit any fact's key, value, or data type
   - Mark facts as "hidden" if you don't want the AI to use the actual value (useful for confidential data)
   - Add new facts manually
   - Delete incorrect facts
2. **Review Outline**: The planned document structure as a draggable tree
   - Drag sections to reorder them
   - Edit section titles
   - View and modify section contracts (purpose, required terms, word limits)
   - Add or remove sections
   - Adjust nesting depth
3. **Generate**: Click **Start Generation** to begin
   - Generation runs server-side -- you can close this page and come back later
   - A progress indicator shows which sections are being processed

---

## 6. Document Generation

### How Generation Works

When you click Generate, Documentor:

1. **Freezes your current state** -- facts, sources, settings -- into an immutable job spec
2. **Groups your outline into chapters** (top-level sections)
3. **Processes chapters in parallel** for faster completion
4. **Within each chapter, processes sections one at a time** (serially) to maintain narrative flow
5. **For each section:**
   - Researches relevant web sources (if Tavily is configured)
   - Assembles a context pack with facts, glossary, chapter context, previous sections, and DSO
   - Calls Gemini to draft the section
   - Runs 6 automated validation checks
   - Runs an AI continuity check against the Document State Object
   - Updates the DSO with new entities, terms, and style observations
6. **After all sections complete**, runs a cross-document review for final quality assurance

### Monitoring Progress

You can watch generation progress in real time:

- Each section shows its status: **Planned** > **Queued** > **Running** > **Drafted** > **Validated** (or **Failed**)
- The overall progress bar shows completed vs. total sections
- Per-chapter progress is displayed
- You'll receive a notification when generation completes

### Cancelling Generation

You can cancel generation at any time:

1. Click the **Cancel** button on the generation progress panel
2. The current generation job is cancelled immediately
3. Any sections that have already finished generating are preserved -- you won't lose completed work
4. You can resume later from where it stopped by clicking **Resume Generation**

### Resuming Failed Generation

If generation fails partway through (network error, API quota exceeded, etc.):

1. Go to the document
2. Click **Resume Generation**
3. The system picks up from the first incomplete section
4. Previously completed sections are preserved -- nothing is regenerated

---

## 7. The Document Editor

After generation completes (or anytime you're working on a draft), the document editor provides a full-featured writing environment.

### Editor Toolbar

The toolbar at the top of the editor provides formatting controls:

| Group | Controls |
|-------|----------|
| **Text Style** | Bold, Italic, Underline, Strikethrough |
| **Headings** | H1, H2, H3, H4, H5, H6 |
| **Lists** | Bullet list, Numbered list, Task list |
| **Alignment** | Left, Center, Right, Justify |
| **Insert** | Link, Image, Table, Code block, Block quote, Horizontal rule |
| **Color** | Text color, Background highlight |

### Slash Commands

Type `/` anywhere in the editor to open the command menu:

- `/heading1` through `/heading3` -- Insert headings
- `/bulletlist` -- Unordered list
- `/numberedlist` -- Ordered list
- `/tasklist` -- Checkbox task list
- `/blockquote` -- Block quote
- `/codeblock` -- Syntax-highlighted code block
- `/table` -- Insert a 3x3 table
- `/image` -- Insert image from URL
- `/divider` -- Horizontal rule

### Section Navigation

- Sections appear as structured blocks in the editor
- Click any section in the sidebar outline to jump to it
- Section status badges show generation state (Draft, Validated, etc.)
- The currently active section is highlighted

### Editing Modes

- **Edit Mode**: Full editing capabilities (default after generation)
- **Read-Only Mode**: Displayed during active generation to prevent conflicts
- The editor automatically switches modes based on the document's generation status

---

## 8. AI-Powered Editing

### Inline AI Bar

The inline AI bar lets you improve specific parts of your document:

1. **Select text** in the editor by highlighting it
2. A **floating AI bar** appears near your selection
3. Choose an action:
   - **Improve** -- Enhance clarity, flow, and readability
   - **Expand** -- Add more detail and depth
   - **Simplify** -- Make the text more concise and accessible
   - **Custom** -- Write your own instruction (e.g., "Make this more formal" or "Add statistics")
4. The AI generates a suggestion
5. Review the suggestion in **side-by-side comparison**:
   - Left panel: Your original text
   - Right panel: AI's suggested revision
6. Click **Accept** to apply or **Reject** to keep your original text

### Manual Editing

You can edit any section directly in the editor. Manual edits are tracked as separate versions from AI-generated content, so you always have a complete edit history.

---

## 9. Validation & Quality Assurance

Documentor's validation system is what makes it unique. Every section passes through 7 automated checks.

### The 7 Validation Checks

#### 6 Deterministic Checks (Code-Based, Instant)

1. **Negative Constraints**: Scans for AI refusal patterns ("I cannot...", "As an AI..."), placeholder text ("[insert here]"), and other unwanted patterns
2. **Reserved Token Integrity**: Verifies that all `{{FACT:key}}` references point to valid facts
3. **Citation Integrity**: Ensures all source citations map to valid reference documents
4. **Required Terms Coverage**: Checks that all terms required by the section contract appear in the content
5. **Fact Integrity**: Ensures confidential facts (marked as hidden) aren't accidentally included in the output
6. **Word Count**: Verifies the section meets its minimum/maximum word count requirements

#### 1 AI Check (LLM-Powered)

7. **Continuity Check**: Sends the section + the entire Document State Object to Gemini and asks:
   - Does this section **contradict** anything established earlier?
   - Has it **forgotten** important context from previous sections?
   - Does it use **inconsistent terminology** (e.g., switching between "client" and "customer")?
   - Has the **tone shifted** inappropriately?
   - Are there **factual errors** compared to research findings?

### Viewing Validation Results

#### Validation Sidebar

While in the editor, click the validation icon to open the sidebar:

- See results for all 7 checks at a glance
- Checks are color-coded: green (passed), yellow (warning), red (error)
- Click any check to see detailed information
- Continuity issues include specific descriptions and fix suggestions

#### Inline Annotations

Validation issues can appear as inline annotations in the editor:

- Colored underlines indicate issue locations
- Click an annotation to see the issue description
- Dismiss annotations once addressed

#### Full Validation Report

For a comprehensive view:

1. Open the validation report from the document menu
2. See statistics: total checks, pass rate, issues by severity
3. Review all errors and warnings organized by section
4. View the ReviewFixPlan with targeted fix suggestions
5. Apply fixes selectively

### Understanding Issue Severity

| Severity | Meaning | Action Required |
|----------|---------|----------------|
| **Error** | Critical issue that must be fixed (contradictions, refusal patterns, leaked secrets) | Fix before publishing |
| **Warning** | Potential issue that should be reviewed (missing terms, word count, terminology drift) | Review and decide |
| **Info** | Informational note (style observations, suggestions) | Optional improvement |

---

## 10. Web Research

Documentor can perform live web research during generation to ground your document in real-world facts and data.

### How Research Works

1. For each section, Documentor formulates search queries based on:
   - The section title and purpose
   - Required terms from the section contract
2. Queries are sent to the Tavily API
3. Results are scored for relevance and reliability
4. The top results are included in the AI's context when drafting

### Trusted Sources

The system uses a curated list of trusted sources to prioritize reliable information:

**System Defaults** (always available):
- Government sites (.gov)
- Academic repositories (arxiv.org, scholar.google.com)
- Major news agencies (reuters.com, apnews.com)
- Official documentation sites

**Managing Your Trusted Sources:**
1. Go to **Settings** > **Trusted Sources**
2. View all configured sources with their reliability scores
3. **Add** new domains you trust
4. **Remove** sources you don't want used
5. Each source shows: domain, category, name, reliability score (0-100%)

### Source Reliability

Research results include reliability indicators:
- **High reliability** (80-100%): Trusted sources, verified domains
- **Medium reliability** (50-79%): Known domains without specific scoring
- **Lower reliability** (below 50%): Unknown or unverified domains

These scores factor into how prominently sources are used in generation.

---

## 11. Exporting Documents

Export your completed documents in three formats.

### Markdown (.md)

- Clean, portable Markdown format
- All fact tokens (`{{FACT:key}}`) are resolved to actual values
- Section hierarchy preserved with proper heading levels
- Ideal for: GitHub, documentation platforms, further processing

### PDF (.pdf)

- Clean, readable format rendered server-side via Puppeteer:
  - **Document title** as page heading
  - **Section headings** at appropriate levels
  - **Clean typography** (system sans-serif font, comfortable line height)
  - **A4 page size** with balanced margins
- Ideal for: Printing, formal distribution, client deliverables

### DOCX (.docx)

- Microsoft Word format generated via the `docx` library:
  - **Title** as a DOCX title paragraph
  - **Section headings** mapped to Word heading styles (Heading 1-3)
  - **Body text** preserved as paragraphs
- Ideal for: Collaborative editing in Word, sharing with non-technical stakeholders

### How to Export

1. Open your document in the editor
2. Click the **Export** button in the toolbar
3. Select your desired format (Markdown, PDF, or DOCX)
4. The file downloads automatically as a binary file (PDF/DOCX) or text file (Markdown)

---

## 12. Templates

Templates provide reusable document structures that speed up creation.

### Using Templates

1. During Phase 1 of document creation, browse available templates
2. Templates are filtered by document type
3. Select a template to pre-populate:
   - Document outline (sections and hierarchy)
   - Section contracts (purpose, required terms, word limits)
   - Section skeletons (suggested headings and topics)
4. You can still modify everything after applying a template

### System Templates

Documentor comes with built-in templates for common document types:
- Business Report (executive summary, market analysis, financials, recommendations)
- Product Requirements Document (overview, user stories, requirements, timeline)
- Research Paper (abstract, introduction, methodology, results, discussion)
- And more

### Creating Custom Templates

1. Go to **Templates** from the sidebar
2. Click **Create Template**
3. Fill in:
   - Template name and description
   - Document type
   - Style profile (optional)
4. Build your outline with sections, contracts, and skeletons
5. Save the template for future use

---

## 13. Projects

Projects are containers for organizing related documents.

### Creating a Project

1. Go to **Projects** from the sidebar
2. Click **New Project**
3. Enter a name and description
4. Click **Create**

### Viewing a Project

Click any project card on the Projects page to open the **Project Detail** page:

- **Project info**: See the project name, description, and creation date
- **Document list**: All documents belonging to this project, with status badges, type labels, and last-updated dates
- **Delete documents**: Hover a document to reveal a delete button (with confirmation)
- **New Document**: Click **New Document** to start the creation wizard with the project pre-selected
- **Back**: Click **Back to Projects** to return to the projects list

### Using Projects

- When creating a document, optionally assign it to a project
- View all documents in a project from the project detail page
- Source documents can be shared across documents in the same project

---

## 14. Settings

### API Keys

Configure your AI service credentials:

- **Gemini API Key**: Powers document generation, planning, and validation
- **Tavily API Key**: Enables web research during generation
- Keys are encrypted before storage
- Each user manages their own keys

### Appearance

- **Theme**: Light, Dark, or System (auto-detect)
- **Density**: Comfortable (more spacing) or Compact (more content visible)

### Trusted Sources

Manage the list of web domains used for research reliability scoring:

- View all sources with categories and scores
- Add new trusted domains
- Remove unwanted sources
- System sources cannot be removed but can be supplemented

### Organization

- View organization members and their roles
- Invite new members via email
- Change member roles (Owner, Admin, Editor, Viewer)
- Invitations expire after 7 days

---

## 15. Team Collaboration

### Organizations

Every user belongs to at least one organization (a personal org is auto-created on signup). Organizations provide:

- Shared document access for all members
- Role-based permissions
- Shared trusted source configurations
- Usage tracking across the team

### Inviting Team Members

1. Go to **Settings** > **Organization**
2. Click **Invite Member**
3. Enter the invitee's email address
4. Select a role:
   - **Admin**: Full access including settings
   - **Editor**: Can create and edit documents
   - **Viewer**: Read-only access
5. Click **Send Invite**
6. The invitee receives an email with an invitation link
7. The invitation expires after 7 days

### Accepting an Invitation

1. Click the invitation link in the email
2. If you have an account, log in; otherwise, create one
3. You'll be automatically added to the organization with the assigned role

### Current Limitations

- **Single-user editing**: Only one person can edit a document at a time
- Document locking prevents simultaneous edits during generation
- Real-time collaboration features are planned for a future release

---

## 16. Help & Support

### In-App Help

Click **Help** in the sidebar to access the searchable help center:

- **Getting Started**: First-time setup guide
- **Creating Documents**: Step-by-step creation walkthrough
- **Understanding Validation**: What each check means
- **Using the Editor**: Editor features and shortcuts
- **Managing Templates**: Creating and using templates
- **API Key Setup**: How to get and configure your API keys
- **Keyboard Shortcuts**: Editor keyboard shortcuts reference
- **Troubleshooting**: Common issues and solutions

### Keyboard Shortcuts (Editor)

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + B` | Bold |
| `Ctrl/Cmd + I` | Italic |
| `Ctrl/Cmd + U` | Underline |
| `Ctrl/Cmd + Shift + S` | Strikethrough |
| `Ctrl/Cmd + Shift + H` | Highlight |
| `Ctrl/Cmd + K` | Insert link |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `/` | Open slash command menu |

---

## 17. System Limits

Documentor has the following limits per document:

| Resource | Limit |
|----------|-------|
| Uploaded files | 20 per document |
| File size | 50 MB per file |
| Sections | 500 per document |
| Facts | 200 per document |
| URL sources | 50 per document |
| Custom notes | 100 per document |
| Document title | 200 characters |
| Section word count | 50 - 10,000 words |

### Token Budgets

AI generation consumes tokens. Your daily budget depends on your plan:

| Plan | Daily Token Budget |
|------|-------------------|
| **Free** | 100,000 tokens |
| **Pro** | 1,000,000 tokens |
| **Enterprise** | 10,000,000 tokens |

Token usage is tracked per operation and visible in the Usage Statistics dashboard widget.

---

## 18. FAQ

### General

**Q: How long can my document be?**
A: There is no hard limit on document length. Documentor is designed to handle documents from a few pages to over 1,000 pages. The architecture scales because each section is generated independently with managed context.

**Q: Can I use my own AI API keys?**
A: Yes. You configure your own Google Gemini and Tavily API keys in Settings. Your keys are encrypted before storage and only used for your requests.

**Q: What happens if I close my browser during generation?**
A: Generation continues server-side. You can come back later to find your completed document. You'll receive a notification when generation finishes.

**Q: Can I edit a document while it's being generated?**
A: No. During generation, the editor is in read-only mode to prevent conflicts. Once generation completes, you can freely edit any section.

### Generation

**Q: How does the AI maintain consistency across sections?**
A: Documentor uses a Document State Object (DSO) that tracks every term definition, named entity, cross-reference, and style choice. When generating each section, the DSO is included in the AI's context. After generation, an AI continuity check validates the section against the DSO.

**Q: What if generation fails partway through?**
A: All completed sections are preserved. You can click "Resume" to continue from the first incomplete section. Nothing is regenerated unnecessarily.

**Q: Can I regenerate just one section?**
A: Yes. In the editor, you can select a section and request regeneration with updated instructions. Only that section is regenerated.

**Q: How are chapters processed?**
A: Chapters are processed in parallel for speed. Within each chapter, sections are processed one at a time (serially) to maintain narrative flow and allow each section to reference what came before.

### Validation

**Q: What is the continuity check?**
A: After each section is drafted, Documentor sends it to the AI along with the full Document State Object (all previously established facts, terms, entities, and style). The AI checks whether the new section contradicts, forgets, or drifts from what was established. This is the key innovation that prevents long documents from becoming inconsistent.

**Q: What happens if a validation check fails?**
A: The system automatically retries the section with corrective instructions. If retries are exhausted, the section is marked as "failed" and you can manually review and fix it.

**Q: Can I skip validation?**
A: Validation runs automatically during generation. You can review and dismiss individual warnings in the editor.

### Research

**Q: Is web research required?**
A: No. Web research is optional and only runs if you have a Tavily API key configured. Documents can be generated without web research.

**Q: Can I control which sources are used?**
A: Yes. In Settings > Trusted Sources, you can add or remove domains. You can also filter research to only use trusted sources.

### Export

**Q: Which format should I use?**
A:
- **Markdown**: Best for technical documentation, GitHub, or further processing
- **PDF**: Best for printing, formal reports, and client deliverables
- **DOCX**: Best for sharing with people who use Microsoft Word

**Q: Are fact tokens resolved in exports?**
A: Yes. All `{{FACT:key}}` tokens are replaced with their actual values in all export formats.

### Conversation Mode & Speech-to-Text

**Q: What is Conversation mode?**
A: Conversation mode is the default interface for Phase 2 of the creation wizard. Instead of filling out a form, an AI assistant interviews you one question at a time in a chat-style interface. It tracks your progress, shows which questions you've answered, and suggests a template when you're done with the required questions.

**Q: Can I switch back to the old form view?**
A: Yes. Use the mode toggle at the top of Phase 2 to switch between Conversation and Form mode at any time. Your answers are preserved when you switch.

**Q: How does speech-to-text work?**
A: Click the microphone button in the conversation input area to start dictating. Your speech is transcribed in real time using the browser's built-in Web Speech API -- no extra software or API keys needed. The mic stays active across questions, so you can speak each answer without toggling it on again. It works in Chrome, Edge, and Safari 14.1+.

**Q: Why isn't the microphone button showing up?**
A: The microphone button only appears if your browser supports the Web Speech API. Make sure you're using a supported browser (Chrome, Edge, or Safari 14.1+). Also check that you've granted microphone permission when prompted by the browser.

**Q: What does the "Start Over" button do in the conversation?**
A: It clears the entire conversation history and starts the AI interview from the beginning. This is useful if you change your mind about the direction of the document and want a fresh start.

### Session & Login

**Q: What happens if my session expires while I'm working?**
A: The app automatically redirects you to the login page. After you log back in, you're returned to the page you were on. Any saved progress (e.g., completed generation sections, saved answers) is preserved.

### Account & Security

**Q: Are my API keys secure?**
A: Yes. API keys are encrypted before being stored in the database. They are only decrypted server-side when making API calls on your behalf.

**Q: Can I use Documentor on my phone?**
A: Yes. The interface is responsive and works on phones, tablets, and desktops. Touch targets are sized for comfortable mobile use (minimum 48x48 pixels).

**Q: Who can see my documents?**
A: Documents are scoped to your organization. Only members of your organization can see your documents, based on their role permissions. Row Level Security in the database ensures data isolation.

---

*For additional help, visit the in-app Help Center or contact support.*

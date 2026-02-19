# QA Test Report

**Generated:** 2026-02-16  
**Framework:** Vitest 4.x + Playwright  
**Environment:** Node.js, happy-dom (component tests)  
**Duration:** 3.4s

---

## Summary

| Metric | Value |
|--------|-------|
| Test Suites | 181 passed / 181 total |
| Tests | 593 passed / 593 total |
| Failed | 0 |
| Result | PASS |

## Test Categories

| Category | Files | Tests | Status |
|----------|-------|-------|--------|
| Unit Tests | 33 | 450 | PASS |
| Integration Tests | 8 | 112 | PASS |
| Component Tests | 4 | 31 | PASS |

---

## Unit Tests

### unit/api-client.test.ts

**PASS** — 10/10 tests passed

**api client > get**

- [PASS] makes GET request to correct URL (3ms)
- [PASS] returns error for non-ok response (1ms)
- [PASS] handles network errors (0ms)
- [PASS] handles non-JSON response on error (0ms)

**api client > post**

- [PASS] sends POST with JSON body (0ms)
- [PASS] sends POST without body (0ms)

**api client > patch**

- [PASS] sends PATCH with body (0ms)

**api client > put**

- [PASS] sends PUT with body (0ms)

**api client > delete**

- [PASS] sends DELETE request (0ms)

**api client > headers**

- [PASS] sets Content-Type to application/json (0ms)

### unit/context-pack.test.ts

**PASS** — 23/23 tests passed

**assembleContextPack**

- [PASS] returns a ContextPack with global, chapter, local, dso fields (3ms)
- [PASS] filters facts by expose_value_to_model (1ms)
- [PASS] returns default chapter card when chapterId is null (1ms)
- [PASS] finds matching chapter intent card from DSO (1ms)
- [PASS] fetches previous sections content in order (1ms)
- [PASS] returns empty previous sections when none provided (1ms)
- [PASS] throws on document fetch failure (1ms)
- [PASS] throws on section fetch failure (1ms)
- [PASS] returns default DSO when fetch fails (1ms)

**getPreviousSectionIds**

- [PASS] returns section IDs in ascending order (reversed from DB) (1ms)
- [PASS] respects limit parameter (0ms)
- [PASS] returns empty array on error (0ms)
- [PASS] returns empty array when no previous sections exist (0ms)

**assembleChapterContextPack**

- [PASS] returns full outline with all sections (2ms)
- [PASS] filters sections to write by chapter sectionIds (1ms)
- [PASS] returns allocated facts when fact_assignments exist (1ms)
- [PASS] returns all facts when no fact_assignments (1ms)
- [PASS] includes previous chapter summaries (1ms)
- [PASS] throws on document fetch failure (1ms)
- [PASS] returns default style profile when DSO fetch fails (3ms)
- [PASS] returns intent card matching chapter order (1ms)
- [PASS] returns default intent card when no matching card exists (1ms)
- [PASS] returns empty arrays when allSections result is null (0ms)

### unit/continuity-checker.test.ts

**PASS** — 6/6 tests passed

**checkContinuity**

- [PASS] returns passed=true when no issues found (2ms)
- [PASS] returns passed=false when contradictions found (0ms)
- [PASS] returns passed=true with warnings only (0ms)
- [PASS] handles API errors gracefully (3ms)
- [PASS] handles malformed JSON response (0ms)
- [PASS] parses text-based tone shift detection (0ms)

### unit/creation-store.test.ts

**PASS** — 27/27 tests passed

**useCreationStore > phase navigation**

- [PASS] starts at phase 1 (1ms)
- [PASS] advances to next phase (0ms)
- [PASS] does not exceed phase 3 (0ms)
- [PASS] goes to previous phase (0ms)
- [PASS] does not go below phase 1 (0ms)
- [PASS] sets phase directly (0ms)

**useCreationStore > phase 1 - doc type and template**

- [PASS] sets document type (0ms)
- [PASS] sets template (0ms)
- [PASS] clears doc type (0ms)

**useCreationStore > phase 2 - Q&A and context**

- [PASS] sets title (0ms)
- [PASS] sets description (0ms)
- [PASS] sets global prompt (0ms)
- [PASS] sets QA answers (1ms)
- [PASS] supports array QA answers (0ms)
- [PASS] adds context source (1ms)
- [PASS] updates context source (0ms)
- [PASS] removes context source (0ms)

**useCreationStore > phase 3 - facts and outline**

- [PASS] sets facts (0ms)
- [PASS] adds a fact (0ms)
- [PASS] updates a fact (0ms)
- [PASS] removes a fact (0ms)
- [PASS] sets outline (0ms)
- [PASS] updates outline item (0ms)
- [PASS] adds outline item (0ms)
- [PASS] removes outline item (0ms)
- [PASS] moves outline item (0ms)

**useCreationStore > reset**

- [PASS] resets all state to initial (0ms)

### unit/default-templates.test.ts

**PASS** — 10/10 tests passed

**DEFAULT_TEMPLATES**

- [PASS] has 5 default templates (1ms)
- [PASS] each template has required fields (1ms)
- [PASS] each section has a contract with purpose (3ms)
- [PASS] section orders are sequential (1ms)
- [PASS] business report template has correct structure (0ms)
- [PASS] PRD template has correct structure (0ms)
- [PASS] book template has chapter structure (0ms)
- [PASS] legal template has signature section (0ms)
- [PASS] research template starts with abstract (0ms)
- [PASS] word limits are valid (1ms)

### unit/doc-types.test.ts

**PASS** — 6/6 tests passed

**DOC_TYPES**

- [PASS] has 6 document types (1ms)
- [PASS] includes all expected types (1ms)
- [PASS] each type has required fields (1ms)

**getDocType**

- [PASS] returns correct type by id (0ms)
- [PASS] returns undefined for unknown id (0ms)
- [PASS] returns custom type (0ms)

### unit/document-store.test.ts

**PASS** — 15/15 tests passed

**useDocumentStore**

- [PASS] initial state has null document (2ms)
- [PASS] setDocument sets current document (0ms)
- [PASS] setDocument to null clears document (0ms)
- [PASS] setSections replaces all sections (1ms)
- [PASS] addSection appends to existing sections (1ms)
- [PASS] updateSection updates matching section by id (0ms)
- [PASS] updateSection leaves non-matching sections unchanged (0ms)
- [PASS] removeSection removes by id (1ms)
- [PASS] setFacts replaces all facts (1ms)
- [PASS] addFact appends to existing facts (0ms)
- [PASS] updateFact updates matching fact (0ms)
- [PASS] removeFact removes by id (0ms)
- [PASS] setDSO sets and clears DSO (0ms)
- [PASS] setLoading toggles loading state (0ms)
- [PASS] reset returns to initial state (0ms)

### unit/docx-export.test.ts

**PASS** — 5/5 tests passed

**exportToDocx**

- [PASS] creates a document buffer (1ms)
- [PASS] creates document with sections (2ms)
- [PASS] creates paragraphs for each section (0ms)
- [PASS] handles empty sections (0ms)
- [PASS] handles multi-paragraph content (0ms)

### unit/editor-sections.test.ts

**PASS** — 12/12 tests passed

**editor-sections > extractSectionContent**

- [PASS] returns empty array when no headings are present (95ms)
- [PASS] extracts sections from headings with data-section-id (6ms)
- [PASS] collects sibling content until next same-level heading (1ms)
- [PASS] handles nested headings (H2 inside H1 section) (1ms)
- [PASS] returns html and text content for each section (1ms)

**editor-sections > scrollToSection**

- [PASS] calls scrollIntoView on the matching element (2ms)
- [PASS] does nothing when element not found (1ms)
- [PASS] calls setHighlightTarget with sectionId (1ms)
- [PASS] injects highlight style into document.head once (1ms)

**editor-sections > scrollToIssue**

- [PASS] scrolls to heading when no searchText is provided (1ms)
- [PASS] scrolls to matching paragraph when searchText is found (1ms)
- [PASS] falls back to heading when searchText is not found (1ms)

### unit/editor-store.test.ts

**PASS** — 12/12 tests passed

**useEditorStore**

- [PASS] initial state defaults (1ms)
- [PASS] setEditor sets editor instance (0ms)
- [PASS] setDocumentId sets document id (0ms)
- [PASS] setActiveSection sets section id (0ms)
- [PASS] setEditable toggles editable (0ms)
- [PASS] setSelectedText updates text (0ms)
- [PASS] toggleSideBySide flips sideBySideMode (0ms)
- [PASS] toggleSideBySide toggles back (0ms)
- [PASS] setCompareVersions sets versions (1ms)
- [PASS] setValidationSummary sets summary (0ms)
- [PASS] setHighlightTarget sets target (0ms)
- [PASS] reset restores initial state (0ms)

### unit/formatting.test.ts

**PASS** — 32/32 tests passed

**formatDate**

- [PASS] formats a date string (15ms)
- [PASS] formats a Date object (0ms)
- [PASS] handles invalid date gracefully (0ms)

**formatDateTime**

- [PASS] formats a date with time (0ms)

**formatRelativeTime**

- [PASS] returns "just now" for recent times (0ms)
- [PASS] returns minutes ago (0ms)
- [PASS] returns hours ago (0ms)
- [PASS] returns days ago (0ms)
- [PASS] returns full date for old dates (0ms)

**formatTokens**

- [PASS] formats small numbers directly (0ms)
- [PASS] formats thousands with K suffix (0ms)
- [PASS] formats millions with M suffix (0ms)
- [PASS] handles zero (0ms)
- [PASS] handles exact thousands (0ms)

**formatFileSize**

- [PASS] formats bytes (0ms)
- [PASS] formats kilobytes (0ms)
- [PASS] formats megabytes (0ms)
- [PASS] handles zero (0ms)
- [PASS] formats gigabytes (0ms)

**truncate**

- [PASS] returns short strings unchanged (0ms)
- [PASS] truncates long strings with ellipsis (1ms)
- [PASS] handles exact length (0ms)
- [PASS] handles single character max (0ms)

**slugify**

- [PASS] converts to lowercase (0ms)
- [PASS] replaces spaces with hyphens (0ms)
- [PASS] removes special characters (0ms)
- [PASS] handles multiple consecutive spaces (0ms)
- [PASS] handles underscores (0ms)

**pluralize**

- [PASS] returns singular for count 1 (0ms)
- [PASS] returns plural for count 0 (0ms)
- [PASS] returns plural for count > 1 (0ms)
- [PASS] uses custom plural when provided (0ms)

### unit/gemini.test.ts

**PASS** — 11/11 tests passed

**getGeminiClient**

- [PASS] throws when no API key is set (1ms)
- [PASS] creates client with env API key (0ms)
- [PASS] creates client with explicit API key (0ms)

**generateContent**

- [PASS] generates text content (1ms)
- [PASS] passes custom model options (2ms)
- [PASS] uses default model when not specified (0ms)
- [PASS] handles missing usage metadata (0ms)

**generateJSON**

- [PASS] parses JSON response (0ms)
- [PASS] throws on invalid JSON response (1ms)
- [PASS] configures JSON response MIME type (0ms)
- [PASS] uses lower temperature for JSON by default (0ms)

### unit/generation-store.test.ts

**PASS** — 8/8 tests passed

**useGenerationStore**

- [PASS] starts with initial state (1ms)
- [PASS] sets active job (0ms)
- [PASS] clears active job (0ms)
- [PASS] updates progress (0ms)
- [PASS] updates section status (0ms)
- [PASS] overwrites previous section status (0ms)
- [PASS] sets generating flag (0ms)
- [PASS] resets all state (0ms)

### unit/job-manager.test.ts

**PASS** — 21/21 tests passed

**createJob**

- [PASS] creates a job and returns its ID (2ms)
- [PASS] throws on insert failure (1ms)

**startJob**

- [PASS] marks job as running (1ms)
- [PASS] throws on update failure (0ms)

**isJobCancelled**

- [PASS] returns true when status is cancelled (0ms)
- [PASS] returns false when status is running (0ms)
- [PASS] returns true when job cannot be read (0ms)

**updateJobProgress**

- [PASS] merges progress with existing data (0ms)
- [PASS] throws when fetch fails (0ms)

**completeJob**

- [PASS] marks job completed and updates document status (0ms)
- [PASS] throws when update fails (0ms)

**failJob**

- [PASS] marks job as failed with reason (0ms)
- [PASS] throws when job not found (0ms)

**createJobStep**

- [PASS] creates a step and returns its ID (0ms)
- [PASS] handles null chapter ID (0ms)

**completeJobStep**

- [PASS] updates step with token data (0ms)
- [PASS] supports failure status (0ms)
- [PASS] throws when update fails (0ms)

**acquireDocumentLock**

- [PASS] acquires lock when no existing lock (0ms)
- [PASS] fails when active lock exists (0ms)
- [PASS] acquires lock when existing lock is stale (0ms)

### unit/layout-registry-store.test.ts

**PASS** — 8/8 tests passed

**useLayoutRegistryStore**

- [PASS] initial state has null pageId (2ms)
- [PASS] registerPage sets all config fields (1ms)
- [PASS] registerPage sets callback functions (0ms)
- [PASS] unregisterPage clears state for matching pageId (1ms)
- [PASS] unregisterPage does nothing for non-matching pageId (1ms)
- [PASS] setVisibleWidgets updates the set (0ms)
- [PASS] registering a new page replaces old one (3ms)
- [PASS] callbacks are callable after registration (1ms)

### unit/limits.test.ts

**PASS** — 10/10 tests passed

**LIMITS**

- [PASS] has reasonable file size limit (1ms)
- [PASS] MAX_FILE_SIZE_BYTES is correctly derived (0ms)
- [PASS] has reasonable section limits (0ms)
- [PASS] min words is less than max words (0ms)
- [PASS] has reasonable document limits (0ms)
- [PASS] has reasonable context limits (0ms)
- [PASS] has reasonable job limits (0ms)
- [PASS] lock timeout is greater than heartbeat interval (0ms)
- [PASS] tier token limits increase with tier (0ms)
- [PASS] source short ID has reasonable length (0ms)

### unit/logger.test.ts

**PASS** — 10/10 tests passed

**logger (server environment)**

- [PASS] debug logs to console.log (16ms)
- [PASS] info logs to console.log (0ms)
- [PASS] warn logs to console.warn (0ms)
- [PASS] error logs to console.error (0ms)
- [PASS] api logs as error for 500+ status (0ms)
- [PASS] api logs as warn for 400+ status (0ms)
- [PASS] api logs as info for 200 status (0ms)
- [PASS] getLogs returns empty array on server (1ms)
- [PASS] clearLogs does not throw on server (1ms)
- [PASS] getLogsByLevel returns empty array on server (0ms)

### unit/markdown-export.test.ts

**PASS** — 12/12 tests passed

**resolveTokens**

- [PASS] replaces single fact token (1ms)
- [PASS] replaces multiple fact tokens (0ms)
- [PASS] preserves unresolvable tokens (0ms)
- [PASS] returns unchanged content when no tokens present (0ms)
- [PASS] handles empty facts (0ms)
- [PASS] handles empty content (0ms)

**exportToMarkdown**

- [PASS] exports a simple document (0ms)
- [PASS] resolves tokens when facts provided (0ms)
- [PASS] does not resolve tokens when facts not provided (0ms)
- [PASS] caps heading depth at h6 (0ms)
- [PASS] handles empty sections (0ms)
- [PASS] exports multiple sections with correct heading hierarchy (1ms)

### unit/markdown-to-html.test.ts

**PASS** — 8/8 tests passed

**markdownToHtml**

- [PASS] converts markdown heading to HTML (5ms)
- [PASS] converts markdown paragraph to HTML (1ms)
- [PASS] converts bold and italic (1ms)
- [PASS] returns empty string for empty input (0ms)
- [PASS] returns empty string for whitespace-only input (0ms)
- [PASS] returns input as-is when starts with HTML tag (0ms)
- [PASS] handles complex markdown (lists, links) (4ms)
- [PASS] converts code blocks (1ms)

### unit/outline-builder.test.ts

**PASS** — 15/15 tests passed

**buildOutlineFromTemplate > template resolution**

- [PASS] returns default sections when no template matches (2ms)
- [PASS] uses matching template when templateId provided (0ms)
- [PASS] falls back to docType template when templateId not found (0ms)

**buildOutlineFromTemplate > extractFacts (tested indirectly)**

- [PASS] detects number data type for "42" (0ms)
- [PASS] detects date data type for "2025-01-15" (0ms)
- [PASS] defaults to text data type (0ms)
- [PASS] skips empty answers (0ms)
- [PASS] joins array answers with comma (0ms)

**buildOutlineFromTemplate > getLengthScaleFactor (tested indirectly)**

- [PASS] returns 0.6 for "short" (0ms)
- [PASS] returns 1.4 for "long" (0ms)
- [PASS] returns 1.8 for "comprehensive" (0ms)
- [PASS] returns 1.0 for "medium" (0ms)

**buildOutlineFromTemplate > generateTitle (tested indirectly)**

- [PASS] uses title answer when present (0ms)
- [PASS] uses product_name with PRD suffix (0ms)
- [PASS] returns fallback for unknown doc type (0ms)

### unit/prompts.test.ts

**PASS** — 23/23 tests passed

**PLANNER_SYSTEM_PROMPT**

- [PASS] contains expected instructions (1ms)

**buildPlannerPrompt**

- [PASS] includes document type and title (0ms)
- [PASS] includes description when provided (0ms)
- [PASS] includes global prompt when provided (0ms)
- [PASS] includes QA answers (0ms)
- [PASS] includes context summaries (0ms)
- [PASS] includes template outline when provided (0ms)
- [PASS] omits empty sections (0ms)
- [PASS] includes JSON schema instructions (0ms)

**DRAFTER_SYSTEM_PROMPT**

- [PASS] contains expected rules (0ms)

**buildDrafterPrompt**

- [PASS] includes section title and contract (0ms)
- [PASS] includes required terms from contract (0ms)
- [PASS] includes word count limits (0ms)
- [PASS] includes facts with token syntax (0ms)
- [PASS] includes glossary entries (0ms)
- [PASS] includes previous sections for continuity (0ms)
- [PASS] includes chapter intent card (0ms)

**CONTINUITY_SYSTEM_PROMPT**

- [PASS] contains expected check types (0ms)

**buildContinuityPrompt**

- [PASS] includes section title and content (0ms)
- [PASS] includes glossary entries (0ms)
- [PASS] includes entities (0ms)
- [PASS] includes cross references (0ms)
- [PASS] includes facts and style profile (0ms)

### unit/save-schemas.test.ts

**PASS** — 10/10 tests passed

**createSectionVersionSchema**

- [PASS] validates a minimal version (2ms)
- [PASS] validates a full version with all fields (0ms)
- [PASS] rejects missing content (1ms)
- [PASS] rejects invalid edit_source (0ms)
- [PASS] defaults edit_source to manual (0ms)

**bulkSaveSchema**

- [PASS] validates a bulk save with one section (1ms)
- [PASS] validates multiple sections with html (0ms)
- [PASS] rejects empty sections array (0ms)
- [PASS] rejects invalid sectionId format (0ms)
- [PASS] rejects missing sections field (0ms)

### unit/schemas.test.ts

**PASS** — 26/26 tests passed

**createDocumentSchema**

- [PASS] validates valid input (2ms)
- [PASS] requires title (1ms)
- [PASS] requires doc_type (0ms)
- [PASS] accepts optional fields (0ms)

**createProjectSchema**

- [PASS] validates valid input (0ms)
- [PASS] requires name (0ms)
- [PASS] accepts optional description (0ms)

**startJobSchema**

- [PASS] validates valid input (0ms)
- [PASS] validates all job kinds (0ms)
- [PASS] rejects invalid job kind (0ms)

**createFactSchema**

- [PASS] validates valid input (0ms)
- [PASS] requires key, value, data_type (0ms)

**createSectionSchema**

- [PASS] validates valid input (0ms)
- [PASS] requires title (0ms)
- [PASS] accepts optional contract and skeleton (1ms)

**updateSectionSchema**

- [PASS] allows partial updates (0ms)
- [PASS] allows empty update (0ms)

**exportSchema**

- [PASS] validates markdown format (0ms)
- [PASS] validates pdf format (0ms)
- [PASS] validates docx format (0ms)
- [PASS] rejects invalid format (0ms)

**loginSchema**

- [PASS] validates valid credentials (0ms)
- [PASS] rejects invalid email (0ms)
- [PASS] requires password (0ms)

**signupSchema**

- [PASS] validates valid signup (0ms)
- [PASS] enforces minimum password length (0ms)

### unit/sidebar-store.test.ts

**PASS** — 7/7 tests passed

**useSidebarStore**

- [PASS] initial state is open and not collapsed (1ms)
- [PASS] toggle changes isOpen to false (1ms)
- [PASS] toggle twice returns to open (0ms)
- [PASS] setOpen sets isOpen directly (0ms)
- [PASS] setCollapsed sets collapsed state (0ms)
- [PASS] multiple state changes are independent (0ms)
- [PASS] has persist storage key configured (0ms)

### unit/state-machine.test.ts

**PASS** — 7/7 tests passed

**updateDSO**

- [PASS] throws when DSO not found (2ms)
- [PASS] extracts bold glossary terms (1ms)
- [PASS] extracts acronyms from content (1ms)
- [PASS] extracts cross-references (0ms)
- [PASS] extracts entities that appear multiple times (0ms)
- [PASS] preserves existing glossary entries (0ms)
- [PASS] updates style profile based on content analysis (0ms)

### unit/text-diff.test.ts

**PASS** — 9/9 tests passed

**computeWordDiff**

- [PASS] returns equal for identical strings (1ms)
- [PASS] detects added words (0ms)
- [PASS] detects removed words (0ms)
- [PASS] handles completely different strings (0ms)
- [PASS] handles empty before string (0ms)
- [PASS] handles empty after string (0ms)
- [PASS] handles both empty strings (0ms)
- [PASS] handles word replacement in the middle (0ms)
- [PASS] merges consecutive same-type segments (0ms)

### unit/token-counter.test.ts

**PASS** — 7/7 tests passed

**estimateTokens**

- [PASS] estimates tokens for a short string (1ms)
- [PASS] estimates tokens for a longer string (0ms)
- [PASS] returns 0 for empty string (0ms)

**estimateContextPackTokens**

- [PASS] estimates tokens for minimal context pack (0ms)
- [PASS] increases with more facts (0ms)
- [PASS] increases with glossary entries (0ms)
- [PASS] increases with previous sections (0ms)

### unit/tree-utils.test.ts

**PASS** — 18/18 tests passed

**buildTree**

- [PASS] builds a tree from flat sections (2ms)
- [PASS] handles nested children (0ms)
- [PASS] returns empty array for empty input (0ms)
- [PASS] handles single root node (0ms)

**flattenTree**

- [PASS] flattens a tree back to a flat list (0ms)
- [PASS] preserves order (0ms)
- [PASS] returns empty array for empty tree (0ms)

**reindex**

- [PASS] assigns sequential order_index values (0ms)
- [PASS] preserves existing depth values (0ms)
- [PASS] supports custom start index (0ms)

**getAncestors**

- [PASS] returns empty for root nodes (0ms)
- [PASS] returns parent for depth-1 nodes (0ms)
- [PASS] returns full ancestor chain for deeply nested nodes (0ms)
- [PASS] returns empty for unknown ID (0ms)

**getDescendants**

- [PASS] returns all descendants of a node (0ms)
- [PASS] returns empty for leaf nodes (0ms)
- [PASS] returns direct children and their children (0ms)
- [PASS] returns empty for unknown ID (0ms)

### unit/universal-checks.test.ts

**PASS** — 14/14 tests passed

**checkStructure with sectionId**

- [PASS] includes sectionId in issues for empty sections (3ms)
- [PASS] passes for non-empty sections without structural issues (0ms)
- [PASS] checkSectionLength includes sectionId for short sections (1ms)
- [PASS] checkSectionLength includes sectionId for long sections (0ms)
- [PASS] includes sectionId for heading depth jumps (0ms)
- [PASS] passes for well-structured sections (0ms)
- [PASS] works without id field (backward compat) (0ms)

**checkDuplication with sectionId**

- [PASS] includes section IDs in duplication matches (1ms)
- [PASS] passes when sections are different (0ms)

**checkIncompleteContent with sectionId**

- [PASS] includes sectionId for TODO markers (0ms)
- [PASS] includes sectionId for trailing ellipsis (0ms)
- [PASS] includes sectionId for unclosed parentheticals (0ms)
- [PASS] passes for clean content (0ms)
- [PASS] works without id field (0ms)

### unit/validation-checks.test.ts

**PASS** — 35/35 tests passed

**checkNegativeConstraints**

- [PASS] passes on clean content (1ms)
- [PASS] fails on AI refusal patterns (0ms)
- [PASS] fails on "As an AI" pattern (0ms)
- [PASS] fails on placeholder text (0ms)
- [PASS] fails on TODO markers (0ms)
- [PASS] fails on lorem ipsum (0ms)
- [PASS] fails on "your X here" patterns (0ms)
- [PASS] detects multiple issues (0ms)

**checkReservedTokens**

- [PASS] passes when no fact tokens exist (0ms)
- [PASS] passes when all tokens resolve (0ms)
- [PASS] fails when tokens are unresolved (0ms)
- [PASS] passes with empty valid keys and no tokens (0ms)
- [PASS] severity is warning (0ms)

**checkCitationIntegrity**

- [PASS] passes when no citations exist (0ms)
- [PASS] passes when citations are valid (0ms)
- [PASS] fails on invalid citation IDs (0ms)
- [PASS] severity is warning (0ms)

**checkRequiredTerms**

- [PASS] passes when all terms present (0ms)
- [PASS] is case insensitive (0ms)
- [PASS] fails when terms are missing (0ms)
- [PASS] passes with empty required terms (0ms)
- [PASS] severity is warning (0ms)

**checkFactIntegrity**

- [PASS] passes when no hidden facts exist (0ms)
- [PASS] passes when hidden facts are not leaked (0ms)
- [PASS] fails when hidden facts are leaked (0ms)
- [PASS] detects multiple leaked facts (0ms)
- [PASS] severity is error (0ms)

**checkWordCount**

- [PASS] passes within bounds (0ms)
- [PASS] fails below minimum (0ms)
- [PASS] fails above maximum (0ms)
- [PASS] passes with no bounds (0ms)
- [PASS] severity is warning (0ms)

**runDeterministicChecks**

- [PASS] runs all 6 checks (1ms)
- [PASS] all pass on clean content (0ms)
- [PASS] catches mixed failures (0ms)

### unit/validation-fix-mapper.test.ts

**PASS** — 14/14 tests passed

**mapCheckToFix**

- [PASS] maps structure to custom action (1ms)
- [PASS] maps structure to custom regardless of message (0ms)
- [PASS] maps section_length to expand action (0ms)
- [PASS] maps negative_constraints to custom action (0ms)
- [PASS] maps incomplete_content to expand action (0ms)
- [PASS] maps tone_consistency with dominantTone detail (0ms)
- [PASS] maps tone_consistency defaults to professional (0ms)
- [PASS] maps duplication to rewrite action (0ms)
- [PASS] maps continuity to custom action (0ms)
- [PASS] maps required_terms with missing terms (0ms)
- [PASS] maps required_terms without missing details (0ms)
- [PASS] maps word_count "below" to expand (0ms)
- [PASS] maps word_count above to shorten (0ms)
- [PASS] handles unknown check name with fallback (0ms)

### unit/validation-helpers.test.ts

**PASS** — 12/12 tests passed

**extractDetailItems**

- [PASS] returns message when no details (1ms)
- [PASS] returns empty array when no message and no details (0ms)
- [PASS] extracts from found[] array (incomplete content format) (1ms)
- [PASS] extracts label and match from found items (0ms)
- [PASS] extracts from issues[] array (structure format) (0ms)
- [PASS] handles issue field in issues items (0ms)
- [PASS] extracts from matches[] array (duplication format) (0ms)
- [PASS] includes sectionAId and sectionBId from matches (0ms)
- [PASS] extracts from repeatedThemes[] array (0ms)
- [PASS] falls back to message for unknown detail format (0ms)
- [PASS] handles empty found array (0ms)
- [PASS] handles null details (0ms)

### unit/validation-sidebar.test.ts

**PASS** — 7/7 tests passed

**ValidationSidebar detail extraction patterns**

- [PASS] extracts found items from negative_constraints (1ms)
- [PASS] extracts issues from structure check (0ms)
- [PASS] extracts matches from duplication check (0ms)
- [PASS] falls back to message when no details (0ms)
- [PASS] falls back to message for unknown details shape (0ms)

**ValidationSidebar count computation**

- [PASS] counts errors, warnings, and passed from combined checks (0ms)
- [PASS] counts correctly when all checks pass (0ms)

## Integration Tests

### integration/documents-api.test.ts

**PASS** — 17/17 tests passed

**GET /api/v1/documents**

- [PASS] returns 401 when not authenticated (4ms)
- [PASS] returns list of documents (1ms)
- [PASS] returns 500 on database error (16ms)

**POST /api/v1/documents**

- [PASS] returns 401 when not authenticated (2ms)
- [PASS] returns 400 for invalid body (13ms)
- [PASS] returns 400 when no org found (2ms)
- [PASS] creates document and returns 201 (2ms)

**GET /api/v1/documents/:id**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 404 when document not found (2ms)
- [PASS] returns document with sections, facts, and dso (1ms)

**PATCH /api/v1/documents/:id**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 400 for invalid body (1ms)
- [PASS] returns 404 when document not found (4ms)
- [PASS] updates document successfully (4ms)

**DELETE /api/v1/documents/:id**

- [PASS] returns 401 when not authenticated (2ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] deletes document and related data (2ms)

### integration/export-api.test.ts

**PASS** — 6/6 tests passed

**POST /api/v1/export**

- [PASS] returns 401 when not authenticated (21ms)
- [PASS] returns 400 for invalid format (7ms)
- [PASS] returns 404 when document not found (11ms)
- [PASS] exports markdown format with correct content (25ms)
- [PASS] exports docx format (returns correct content-type) (23ms)
- [PASS] exports pdf format (returns application/pdf content-type) (1ms)

### integration/facts-sources-api.test.ts

**PASS** — 18/18 tests passed

**GET /api/v1/documents/:id/facts**

- [PASS] returns 401 when not authenticated (4ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] returns facts list (2ms)

**POST /api/v1/documents/:id/facts**

- [PASS] returns 400 for invalid body (20ms)
- [PASS] creates fact and returns 201 (2ms)

**PATCH /api/v1/documents/:id/facts**

- [PASS] returns 400 for invalid body (2ms)
- [PASS] returns 404 when fact not found (2ms)
- [PASS] updates fact successfully (1ms)

**DELETE /api/v1/documents/:id/facts**

- [PASS] returns 404 when fact not found (1ms)
- [PASS] deletes fact and returns confirmation (1ms)

**GET /api/v1/sources**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 400 when no document_id or project_id param (1ms)
- [PASS] returns sources filtered by document_id (1ms)

**POST /api/v1/sources**

- [PASS] returns 400 for invalid body (1ms)
- [PASS] creates URL source (1ms)
- [PASS] creates file source (1ms)

**DELETE /api/v1/sources**

- [PASS] returns 404 when source not found (1ms)
- [PASS] deletes source and associated chunks (1ms)

### integration/import-api.test.ts

**PASS** — 8/8 tests passed

**POST /api/v1/documents/import**

- [PASS] returns 401 when not authenticated (6ms)
- [PASS] returns 400 for invalid file extension (.pdf) (4ms)
- [PASS] returns 400 for empty file (1ms)
- [PASS] returns 400 when no file provided (1ms)
- [PASS] returns 400 when no org found (1ms)
- [PASS] creates document and returns 201 for valid .md file (20ms)
- [PASS] parses multiple sections from markdown headings (8ms)
- [PASS] returns 201 for .txt file (2ms)

### integration/jobs-api.test.ts

**PASS** — 18/18 tests passed

**GET /api/v1/jobs**

- [PASS] returns 401 when not authenticated (4ms)
- [PASS] returns jobs list (17ms)
- [PASS] filters by document_id query param (2ms)
- [PASS] filters by job_id query param (1ms)

**POST /api/v1/jobs**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 400 for invalid body (2ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] returns 409 when active job exists (1ms)
- [PASS] creates job and triggers Inngest event (2ms)
- [PASS] triggers correct Inngest event for generate kind (2ms)

**GET /api/v1/jobs/:id**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 404 when job not found (1ms)
- [PASS] returns job with progress summary (1ms)

**POST /api/v1/jobs/:id (cancel)**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 400 for invalid action (1ms)
- [PASS] returns 404 when job not found (1ms)
- [PASS] returns 409 when job is not cancellable (1ms)
- [PASS] cancels a running job (1ms)

### integration/resources-api.test.ts

**PASS** — 21/21 tests passed

**GET /api/v1/projects**

- [PASS] returns 401 when not authenticated (7ms)
- [PASS] returns projects list (19ms)

**POST /api/v1/projects**

- [PASS] returns 400 for invalid body (3ms)
- [PASS] returns 400 when no org found (1ms)
- [PASS] creates project and returns 201 (1ms)

**GET /api/v1/templates**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 400 when no org found (1ms)
- [PASS] returns templates list (1ms)

**POST /api/v1/templates**

- [PASS] returns 400 for invalid body (1ms)
- [PASS] creates template and returns 201 (1ms)

**GET /api/v1/users/settings**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns defaults when no settings exist (1ms)
- [PASS] masks API keys in response (1ms)

**PATCH /api/v1/users/settings**

- [PASS] returns 400 for invalid body (1ms)
- [PASS] updates existing settings (3ms)
- [PASS] creates settings when none exist (1ms)

**POST /api/v1/export**

- [PASS] returns 401 when not authenticated (1ms)
- [PASS] returns 400 for invalid body (3ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] exports markdown with correct content-type (1ms)
- [PASS] exports pdf format (2ms)

### integration/sections-api.test.ts

**PASS** — 16/16 tests passed

**GET /api/v1/documents/:id/sections**

- [PASS] returns 401 when not authenticated (3ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] returns sections list (2ms)

**POST /api/v1/documents/:id/sections**

- [PASS] returns 400 for invalid body (3ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] creates section and returns 201 (1ms)

**GET /api/v1/documents/:id/sections/:sectionId**

- [PASS] returns 404 when section not found (17ms)
- [PASS] returns section with version history (1ms)

**PATCH /api/v1/documents/:id/sections/:sectionId**

- [PASS] returns 400 for invalid body (2ms)
- [PASS] returns 404 when section not found (1ms)
- [PASS] updates section successfully (1ms)

**DELETE /api/v1/documents/:id/sections/:sectionId**

- [PASS] returns 404 when section not found (15ms)
- [PASS] deletes section and returns confirmation (2ms)

**PUT /api/v1/documents/:id/sections (reorder)**

- [PASS] returns 400 for invalid body (1ms)
- [PASS] returns 404 when document not found (3ms)
- [PASS] reorders sections successfully (4ms)

### integration/validate-api.test.ts

**PASS** — 8/8 tests passed

**POST /api/v1/documents/:id/validate**

- [PASS] returns 401 when not authenticated (7ms)
- [PASS] returns 400 when no checks specified (empty array) (1ms)
- [PASS] returns 400 for unknown check names (1ms)
- [PASS] returns 404 when document not found (1ms)
- [PASS] runs structure check and returns results (1ms)
- [PASS] runs incomplete_content check detecting TODO markers (2ms)
- [PASS] runs duplication check with duplicate content (1ms)
- [PASS] blocks DSO checks for uploaded documents (1ms)

## Component Tests

### unit/components/export-dialog.test.tsx

**PASS** — 8/8 tests passed

**ExportDialog**

- [PASS] renders the export trigger button (34ms)
- [PASS] opens dialog when the trigger button is clicked (89ms)
- [PASS] shows all 4 format options (61ms)
- [PASS] shows the defaultFormat option first when provided (63ms)
- [PASS] shows error when editor is null and a non-docx format is selected (121ms)
- [PASS] disables all format buttons during export (126ms)
- [PASS] exports markdown successfully by creating a blob and calling createObjectURL (105ms)
- [PASS] exports docx via fetch API (139ms)

### unit/components/import-dialog.test.tsx

**PASS** — 7/7 tests passed

**ImportDialog**

- [PASS] renders the import trigger button (27ms)
- [PASS] opens dialog when the trigger button is clicked (76ms)
- [PASS] shows doc type selector with all type options (66ms)
- [PASS] shows the dropzone for file upload (41ms)
- [PASS] calls fetch with FormData when a file is uploaded (122ms)
- [PASS] calls onImportSuccess with the new document id on successful import (109ms)
- [PASS] shows error message when import fails (108ms)

### unit/components/outline-sidebar.test.tsx

**PASS** — 7/7 tests passed

**OutlineSidebar**

- [PASS] shows empty state when no sections are provided (19ms)
- [PASS] renders section titles (17ms)
- [PASS] indents sections based on depth (5ms)
- [PASS] shows collapse toggle for parent sections with children (7ms)
- [PASS] collapses children when collapse toggle is clicked (75ms)
- [PASS] shows section count in the header (5ms)
- [PASS] calls scrollToIssue when a section title is clicked (58ms)

### unit/components/url-input-dialog.test.tsx

**PASS** — 9/9 tests passed

**UrlInputDialog**

- [PASS] renders dialog when open (53ms)
- [PASS] renders input with default placeholder (14ms)
- [PASS] renders input with custom placeholder (13ms)
- [PASS] submit button is disabled when input is empty (17ms)
- [PASS] shows error for invalid URL on submit (183ms)
- [PASS] calls onSubmit with valid URL (305ms)
- [PASS] clears input and error after successful submit (341ms)
- [PASS] cancel button closes dialog (63ms)
- [PASS] clears error when user types after invalid submit (154ms)

## E2E Tests (Playwright)

E2E tests require a running dev server and are not included in the automated Vitest run.
Run separately with: `npm run test:e2e`

| Test File | Scenarios |
|-----------|-----------|
| `__tests__/e2e/navigation.spec.ts` | Root redirect, login page, 404, sidebar nav, breadcrumbs, doc switcher |

---

## Excluded from Testing (LLM / External API)

The following modules require external API calls (Gemini) and are excluded:

- `src/lib/ai/gemini.ts` — Gemini API client
- `src/lib/generation/planner.ts` — Document outline generation
- `src/lib/generation/drafter.ts` — Section drafting
- `src/lib/generation/chapter-drafter.ts` — Chapter drafting
- `src/lib/generation/reviewer.ts` — Content review
- `src/lib/validation/continuity-checker.ts` — LLM continuity checks
- `src/inngest/functions/*` — Background generation jobs
- `src/app/api/v1/ai/**` — AI API routes (inline, wizard, detect-outline)

---

## How to Run

| Command | Description |
|---------|-------------|
| `npm test` | Run all Vitest tests (unit + integration + component) |
| `npm run test:unit` | Run unit tests only |
| `npm run test:integration` | Run integration tests only |
| `npm run test:coverage` | Run with V8 coverage report |
| `npm run test:e2e` | Run Playwright E2E tests (requires dev server) |
| `npm run test:type` | TypeScript type check |
| `npm run test:all` | Vitest + type check |
| `/qa` | Claude Code skill — runs full QA suite and reports results |

## HTML Reports

Vitest HTML reports are auto-generated on each test run at `html-report/index.html`.
Open in a browser for an interactive, browsable view of all test results.

Generate: `npm test` (always outputs HTML) or `npx vitest run --reporter=html`

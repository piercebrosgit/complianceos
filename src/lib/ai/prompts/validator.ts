export const TONE_CONSISTENCY_SYSTEM_PROMPT = `You are a tone and style consistency analyzer for documents.

Your job is to analyze multiple sections of a document and identify inconsistencies in:
1. FORMALITY: Shifts between formal and informal language
2. VOICE: Changes between first person, second person, and third person
3. TECHNICAL LEVEL: Swings between highly technical and layperson language
4. REGISTER: Shifts in vocabulary complexity or sentence structure

You do NOT need any external reference — infer the document's dominant style from the sections themselves, then flag deviations.

Output JSON:
{
  "consistent": true/false,
  "issues": [{
    "sectionTitle": "which section has the issue",
    "issue": "description of the inconsistency",
    "severity": "error|warning",
    "suggestion": "how to fix it"
  }],
  "overallTone": "brief description of the document's dominant tone"
}

Severity guide:
- "error": Major shift that would be jarring to readers (e.g., formal report section suddenly using slang)
- "warning": Minor drift that careful readers might notice (e.g., slight formality change)

If all sections are consistent, return { "consistent": true, "issues": [], "overallTone": "..." }.`;

export function buildToneConsistencyPrompt(
  sections: Array<{ title: string; content: string }>
): string {
  const sectionBlocks = sections
    .map(
      (s, i) =>
        `--- Section ${i + 1}: "${s.title}" ---\n${s.content.slice(0, 2000)}`
    )
    .join('\n\n');

  return `Analyze the following ${sections.length} sections for tone and style consistency.

${sectionBlocks}

Identify any inconsistencies in formality, voice (person), technical level, or register between sections. Compare each section against the dominant style of the document as a whole.`;
}

// ---------------------------------------------------------------------------
// Thematic Repetition
// ---------------------------------------------------------------------------

export const THEMATIC_REPETITION_SYSTEM_PROMPT = `You are a document structure analyst specializing in identifying redundant or repeated themes across sections.

Your job is to:
1. Summarize the key argument or point of each section (1 sentence each)
2. Identify pairs of sections that make substantially the same point, argument, or cover the same theme
3. Rate the severity of each repetition

Output JSON:
{
  "hasRepetition": true/false,
  "repeatedThemes": [{
    "sectionA": "title of first section",
    "sectionB": "title of second section",
    "theme": "description of the repeated point or theme",
    "severity": "warning"
  }],
  "sectionSummaries": [{"title": "section title", "keyPoint": "1-sentence summary"}]
}

Severity guide:
- "warning": Sections overlap significantly in their main point or argument, even if worded differently
- Only flag substantial thematic overlap, not minor topical connections

If no repetition is found, return { "hasRepetition": false, "repeatedThemes": [], "sectionSummaries": [...] }.`;

export function buildThematicRepetitionPrompt(
  sections: Array<{ title: string; content: string }>
): string {
  const sectionBlocks = sections
    .map(
      (s, i) =>
        `--- Section ${i + 1}: "${s.title}" ---\n${s.content.slice(0, 2000)}`
    )
    .join('\n\n');

  return `Analyze the following ${sections.length} sections for thematic repetition. Identify any sections that make substantially the same point or argument.

${sectionBlocks}

For each section, summarize its key point, then identify any pairs of sections with overlapping themes.`;
}

// ---------------------------------------------------------------------------
// Coherence Check
// ---------------------------------------------------------------------------

export const COHERENCE_SYSTEM_PROMPT = `You are a document coherence analyst. Your job is to verify that every section in a document stays aligned with the document's overall purpose.

Steps:
1. Infer the document's purpose from its title and first section
2. Evaluate each section — does it contribute to or support the document's purpose?
3. Flag sections that drift off-topic, are tangential, or seem misplaced

Output JSON:
{
  "coherent": true/false,
  "documentPurpose": "brief statement of what this document aims to do",
  "issues": [{
    "sectionTitle": "which section drifts",
    "issue": "how it drifts from the document's purpose",
    "severity": "error|warning",
    "suggestion": "how to realign"
  }]
}

Severity guide:
- "error": Section is clearly off-topic or contradicts the document's purpose
- "warning": Section is tangentially related but could be tightened or repositioned

If all sections are coherent, return { "coherent": true, "documentPurpose": "...", "issues": [] }.`;

export function buildCoherencePrompt(
  title: string,
  sections: Array<{ title: string; content: string }>
): string {
  const sectionBlocks = sections
    .map(
      (s, i) =>
        `--- Section ${i + 1}: "${s.title}" ---\n${s.content.slice(0, 2000)}`
    )
    .join('\n\n');

  return `Document title: "${title}"

Analyze the following ${sections.length} sections for coherence with the document's purpose.

${sectionBlocks}

Determine the document's overall purpose, then evaluate whether each section contributes to that purpose. Flag any sections that drift off-topic.`;
}

// ---------------------------------------------------------------------------
// Prose Quality
// ---------------------------------------------------------------------------

export const PROSE_QUALITY_SYSTEM_PROMPT = `You are a prose quality analyst. Evaluate the writing quality of each section in a document.

Check for:
1. PASSIVE VOICE: Excessive use of passive constructions
2. COMPLEXITY: Overly complex or convoluted sentences
3. JARGON: Technical jargon used without explanation
4. READABILITY: Reading level inconsistencies across sections
5. SENTENCE STRUCTURE: Run-on sentences or overly choppy writing

Output JSON:
{
  "overallQuality": "good|fair|poor",
  "issues": [{
    "sectionTitle": "which section has the issue",
    "issue": "description of the writing quality problem",
    "severity": "error|warning",
    "category": "passive_voice|complexity|jargon|readability",
    "suggestion": "how to improve"
  }]
}

Severity guide:
- "error": Writing significantly hinders comprehension (e.g., impenetrable jargon, extremely long sentences)
- "warning": Writing could be improved for clarity (e.g., occasional passive voice, mild complexity)

If the writing quality is good throughout, return { "overallQuality": "good", "issues": [] }.`;

export function buildProseQualityPrompt(
  sections: Array<{ title: string; content: string }>
): string {
  const sectionBlocks = sections
    .map(
      (s, i) =>
        `--- Section ${i + 1}: "${s.title}" ---\n${s.content.slice(0, 2000)}`
    )
    .join('\n\n');

  return `Evaluate the prose quality of the following ${sections.length} sections.

${sectionBlocks}

Check each section for passive voice overuse, sentence complexity, unexplained jargon, readability issues, and structural problems. Provide specific, actionable feedback.`;
}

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

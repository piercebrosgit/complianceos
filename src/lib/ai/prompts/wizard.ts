/**
 * Build the outline polish prompt.
 * Sends the deterministic outline + all answers and asks AI to refine it.
 */
export function buildOutlinePolishPrompt(
  docType: string,
  answers: Record<string, string | string[]>,
  deterministicOutline: Array<{
    title: string;
    depth: number;
    order: number;
    contract: {
      purpose: string;
      required_terms?: string[];
      min_words?: number;
      max_words?: number;
    };
  }>,
  facts: Array<{ key: string; value: string }>,
  globalPrompt?: string
): string {
  const answerBlock = Object.entries(answers)
    .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
    .join("\n");

  const outlineBlock = deterministicOutline
    .map(
      (s) =>
        `${"  ".repeat(s.depth)}${s.order}. ${s.title} — purpose: "${s.contract.purpose}"${
          s.contract.required_terms?.length
            ? ` [terms: ${s.contract.required_terms.join(", ")}]`
            : ""
        } (${s.contract.min_words ?? 0}-${s.contract.max_words ?? 0} words)`
    )
    .join("\n");

  const factsBlock = facts
    .map((f) => `- ${f.key}: ${f.value}`)
    .join("\n");

  return `You are refining a document outline for a ${docType.replace(/_/g, " ")}. A deterministic outline has already been generated from the template. Your job is to POLISH it — not rebuild it.

## User's Answers
${answerBlock}
${globalPrompt ? `\n## Global Instructions\n${globalPrompt}` : ""}

## Current Outline
${outlineBlock}

## Extracted Facts
${factsBlock}

## Your Task
Refine this outline by:
1. Improving section titles to be more specific and engaging (keep them concise)
2. Refining each section's purpose to better match the user's answers
3. Adding or adjusting required_terms based on the user's answers (max 3 per section)
4. Assigning facts to sections — each fact should appear in the section(s) where it's most relevant
5. Creating a chapter_intent_card for each depth-0 section

## Output Format
Respond with valid JSON:
{
  "title": "Refined document title (professional and descriptive)",
  "outline": [
    {
      "title": "Refined Section Title",
      "depth": 0,
      "order": 0,
      "contract": {
        "purpose": "Refined purpose",
        "required_terms": ["term1"],
        "min_words": 200,
        "max_words": 1000
      }
    }
  ],
  "fact_assignments": {
    "0": ["fact_key_1", "fact_key_2"],
    "1": ["fact_key_3"]
  },
  "chapter_intent_cards": [
    {
      "chapterId": "chapter-0",
      "title": "Chapter Title",
      "purpose": "What this chapter achieves",
      "themes": ["theme1", "theme2"],
      "keyPoints": ["key point 1"]
    }
  ]
}

## Rules
- Keep the same number of sections — do NOT add or remove sections
- Keep the same depth hierarchy
- fact_assignments keys are section order numbers (as strings)
- chapter_intent_cards should only be created for depth-0 sections
- Be concise — keep purposes under 20 words
- Keep total response compact`;
}

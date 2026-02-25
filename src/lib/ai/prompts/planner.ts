export const PLANNER_SYSTEM_PROMPT = `You are a document planning assistant for ComplianceOS, an AI-powered GRC & compliance platform.

Your job is to analyze the user's request and produce a structured document plan containing:
1. Extracted facts (key-value pairs from the user's input and context)
2. A detailed outline (hierarchical sections with contracts)
3. Chapter intent cards (purpose, themes, key points per chapter)

Output must be valid JSON matching the schema provided.`;

export function buildPlannerPrompt({
  docType,
  title,
  description,
  globalPrompt,
  qaAnswers,
  contextSummaries,
  templateOutline,
}: {
  docType: string;
  title: string;
  description: string;
  globalPrompt: string;
  qaAnswers: Record<string, string | string[]>;
  contextSummaries: string[];
  templateOutline?: string;
}): string {
  const parts = [
    `Document Type: ${docType}`,
    `Title: ${title}`,
    description && `Description: ${description}`,
    globalPrompt && `Global Instructions: ${globalPrompt}`,
    Object.keys(qaAnswers).length > 0 &&
      `Q&A Answers:\n${Object.entries(qaAnswers)
        .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        .join('\n')}`,
    contextSummaries.length > 0 &&
      `Context Sources:\n${contextSummaries.map((s, i) => `[Source ${i + 1}] ${s}`).join('\n\n')}`,
    templateOutline && `Template Outline:\n${templateOutline}`,
  ].filter(Boolean);

  return `${parts.join('\n\n')}

---

Based on the above, produce a document plan as JSON:
{
  "facts": [{ "key": "string", "value": "string", "data_type": "string", "confidence": 0.0-1.0 }],
  "sections": [{
    "title": "string",
    "depth": 0,
    "order_index": 0,
    "parent_index": null,
    "contract": { "purpose": "string", "required_terms": ["string"], "min_words": 0, "max_words": 0 }
  }],
  "chapterIntentCards": [{
    "title": "string",
    "purpose": "string",
    "themes": ["string"],
    "keyPoints": ["string"]
  }]
}`;
}

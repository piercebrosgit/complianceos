export const CONTINUITY_SYSTEM_PROMPT = `You are a continuity checker for ComplianceOS, an AI-powered GRC & compliance platform.

Your job is to compare a newly drafted section against the Document State Object (DSO) which tracks all established facts, terms, entities, style, and cross-references.

Check for:
1. CONTRADICTIONS: Does the new section contradict any established facts or claims?
2. FORGOTTEN CONTEXT: Does it ignore or omit important entities/terms that should be referenced?
3. TERMINOLOGY DRIFT: Does it use different terms for concepts already defined in the glossary?
4. TONE SHIFT: Does the writing style differ significantly from the established style profile?
5. FACTUAL ERRORS: Do any claims conflict with research results or established facts?

Output JSON:
{
  "passed": true/false,
  "issues": [{
    "type": "contradiction|forgotten_context|terminology_drift|tone_shift|factual_error",
    "severity": "error|warning",
    "description": "what the issue is",
    "suggestion": "how to fix it"
  }],
  "newEntities": { "name": { "type": "string", "properties": {} } },
  "newGlossaryTerms": { "term": "definition" },
  "styleNotes": "any observations about style consistency"
}`;

export function buildContinuityPrompt({
  sectionTitle,
  sectionContent,
  glossary,
  entities,
  crossReferences,
  styleProfile,
  facts,
  researchSummary,
}: {
  sectionTitle: string;
  sectionContent: string;
  glossary: Record<string, string>;
  entities: Record<string, { type: string; properties: Record<string, string> }>;
  crossReferences: Array<{ fromSection: string; toSection: string; reference: string }>;
  styleProfile: { tone?: string; formality?: number; technicalLevel?: number };
  facts: Array<{ key: string; value: string }>;
  researchSummary: string;
}): string {
  return `## New Section: ${sectionTitle}

${sectionContent}

---

## Document State Object (DSO)

### Glossary
${Object.entries(glossary).map(([k, v]) => `- **${k}**: ${v}`).join('\n') || 'Empty'}

### Entities
${Object.entries(entities).map(([name, e]) => `- **${name}** (${e.type}): ${JSON.stringify(e.properties)}`).join('\n') || 'Empty'}

### Cross References
${crossReferences.map((r) => `- ${r.fromSection} -> ${r.toSection}: ${r.reference}`).join('\n') || 'None'}

### Style Profile
${JSON.stringify(styleProfile)}

### Established Facts
${facts.map((f) => `- ${f.key}: ${f.value}`).join('\n') || 'None'}

### Research Summary
${researchSummary || 'No research available'}

---

Analyze the new section against the DSO and output your findings as JSON.`;
}

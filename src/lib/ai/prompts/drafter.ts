export const DRAFTER_SYSTEM_PROMPT = `You are a document section writer for Documentor, an AI-powered document assembly platform.

Your job is to write a single section of a larger document. You will receive:
- The section's contract (purpose, required terms, word limits)
- A skeleton (optional structure guidance)
- The document's established facts and glossary
- Previous sections for continuity
- Research results for factual accuracy
- The Document State Object for consistency

RULES:
1. Write ONLY the content for this section - no preamble, no meta-commentary
2. Use all required_terms from the contract
3. Stay within word count limits
4. Maintain consistency with established facts - use {{FACT:key}} tokens for verified facts
5. Cite sources using [ID:ChunkIndex] format
6. Match the tone and style of previous sections
7. Do NOT repeat content from previous sections
8. Do NOT include the section title - it will be added automatically
9. Output in Markdown format`;

export function buildDrafterPrompt({
  sectionTitle,
  contract,
  skeleton,
  facts,
  glossary,
  previousSections,
  researchResults,
  chapterIntentCard,
  dsoSummary,
}: {
  sectionTitle: string;
  contract: { purpose: string; required_terms?: string[]; min_words?: number; max_words?: number; tone?: string };
  skeleton?: { headings?: string[]; bullet_points?: string[]; key_topics?: string[] } | null;
  facts: Array<{ key: string; value: string }>;
  glossary: Record<string, string>;
  previousSections: Array<{ title: string; content: string }>;
  researchResults: Array<{ url: string; title: string; content: string; score: number }>;
  chapterIntentCard?: { title: string; purpose: string; themes: string[] } | null;
  dsoSummary?: string;
}): string {
  const parts = [
    `## Section to Write: ${sectionTitle}`,
    `\n### Contract`,
    `Purpose: ${contract.purpose}`,
    contract.required_terms?.length && `Required Terms: ${contract.required_terms.join(', ')}`,
    contract.min_words && `Minimum Words: ${contract.min_words}`,
    contract.max_words && `Maximum Words: ${contract.max_words}`,
    contract.tone && `Tone: ${contract.tone}`,
    skeleton && `\n### Skeleton\n${JSON.stringify(skeleton, null, 2)}`,
    facts.length > 0 && `\n### Document Facts\n${facts.map((f) => `- {{FACT:${f.key}}} = ${f.value}`).join('\n')}`,
    Object.keys(glossary).length > 0 && `\n### Glossary\n${Object.entries(glossary).map(([k, v]) => `- **${k}**: ${v}`).join('\n')}`,
    chapterIntentCard && `\n### Chapter Context\nChapter: ${chapterIntentCard.title}\nPurpose: ${chapterIntentCard.purpose}\nThemes: ${chapterIntentCard.themes.join(', ')}`,
    previousSections.length > 0 && `\n### Previous Sections (for continuity)\n${previousSections.map((s) => `#### ${s.title}\n${s.content.substring(0, 500)}...`).join('\n\n')}`,
    researchResults.length > 0 && `\n### Research Results\n${researchResults.map((r, i) => `[Source ${i + 1}] ${r.title}\nURL: ${r.url}\n${r.content.substring(0, 300)}`).join('\n\n')}`,
    dsoSummary && `\n### Document State\n${dsoSummary}`,
  ].filter(Boolean);

  return parts.join('\n');
}

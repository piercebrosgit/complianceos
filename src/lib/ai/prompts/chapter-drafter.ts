import type {
  ChapterIntentCard,
  SectionContract,
  StyleProfile,
} from '@/types/generation';

export const CHAPTER_DRAFTER_SYSTEM_PROMPT = `You are a professional document writer for ComplianceOS, an AI-powered GRC & compliance platform.

Your job is to write ALL sections within a single chapter of a larger document. You will receive the full document outline, the chapter's intent card, allocated facts, and summaries of previously written chapters.

RULES:
1. Write content for EVERY section listed in "Sections to Write" — no skipping
2. Use ONLY the provided facts — do not invent data, statistics, or claims
3. Reference facts naturally using {{FACT:key}} tokens where appropriate
4. Maintain consistency with the glossary and entities from the Document State
5. Do NOT repeat topics already covered in previous chapters
6. Match the established style (tone, formality, technical level)
7. Do NOT include section titles as headings — they are added automatically
8. Each section must satisfy its contract (purpose, required terms, word limits)
9. Output valid JSON matching the specified format
10. Be substantive and specific, not generic`;

export function buildChapterDrafterPrompt({
  docType,
  docTitle,
  globalPrompt,
  fullOutline,
  chapterIntentCard,
  sectionsToWrite,
  allocatedFacts,
  previousChapterSummaries,
  topicsCovered,
  glossary,
  entities,
  styleProfile,
}: {
  docType: string;
  docTitle: string;
  globalPrompt: string;
  fullOutline: Array<{ title: string; depth: number; order: number; purpose: string }>;
  chapterIntentCard: ChapterIntentCard;
  sectionsToWrite: Array<{ title: string; depth: number; contract: SectionContract }>;
  allocatedFacts: Array<{ key: string; value: string }>;
  previousChapterSummaries: Array<{ title: string; summary: string }>;
  topicsCovered: string[];
  glossary: Record<string, string>;
  entities: Record<string, { type: string }>;
  styleProfile: StyleProfile;
}): string {
  const docTypeLabel = docType.replace(/_/g, ' ');

  const outlineBlock = fullOutline
    .map((s) => `${'  '.repeat(s.depth)}${s.order}. ${s.title} — ${s.purpose}`)
    .join('\n');

  const sectionsBlock = sectionsToWrite
    .map((s) => {
      const lines = [
        `### ${s.title} (depth: ${s.depth})`,
        `Purpose: ${s.contract.purpose}`,
      ];
      if (s.contract.required_terms?.length) {
        lines.push(`Required terms: ${s.contract.required_terms.join(', ')}`);
      }
      lines.push(
        `Word range: ${s.contract.min_words ?? 200}-${s.contract.max_words ?? 1000} words`
      );
      return lines.join('\n');
    })
    .join('\n\n');

  const factsBlock =
    allocatedFacts.length > 0
      ? allocatedFacts.map((f) => `- {{FACT:${f.key}}} = ${f.value}`).join('\n')
      : 'No specific facts allocated to this chapter.';

  const prevSummariesBlock =
    previousChapterSummaries.length > 0
      ? previousChapterSummaries
          .map((s) => `**${s.title}**: ${s.summary}`)
          .join('\n\n')
      : 'This is the first chapter — no previous content.';

  const topicsBlock =
    topicsCovered.length > 0
      ? topicsCovered.join(', ')
      : 'None yet.';

  const glossaryBlock =
    Object.keys(glossary).length > 0
      ? Object.entries(glossary)
          .slice(0, 30)
          .map(([k, v]) => `- **${k}**: ${v}`)
          .join('\n')
      : 'No glossary terms established yet.';

  const entitiesBlock =
    Object.keys(entities).length > 0
      ? Object.entries(entities)
          .slice(0, 20)
          .map(([name, e]) => `- ${name} (${e.type})`)
          .join('\n')
      : 'No entities tracked yet.';

  const sectionTitlesJson = sectionsToWrite.map((s) => s.title);

  return `You are writing a chapter of a ${docTypeLabel} titled "${docTitle}".

## Full Document Outline
${outlineBlock}

## Chapter to Write
Title: ${chapterIntentCard.title}
Purpose: ${chapterIntentCard.purpose}
Themes: ${chapterIntentCard.themes.join(', ') || 'General'}
Key Points: ${chapterIntentCard.keyPoints.join(', ') || 'None specified'}

## Sections to Write
${sectionsBlock}

## Allocated Facts
${factsBlock}

## Previous Chapter Summaries
${prevSummariesBlock}

## Topics Already Covered (DO NOT REPEAT)
${topicsBlock}
${globalPrompt ? `\n## Special Instructions\n${globalPrompt}` : ''}

## Document State
### Glossary
${glossaryBlock}

### Known Entities
${entitiesBlock}

### Style Profile
Tone: ${styleProfile.tone}, Formality: ${styleProfile.formality}/10, Technical Level: ${styleProfile.technicalLevel}/10, Voice: ${styleProfile.voice}

## Output Format
Respond with valid JSON:
{
  "sections": {
    ${sectionTitlesJson.map((t) => `"${t}": "markdown content for this section"`).join(',\n    ')}
  },
  "chapter_summary": "A 2-3 sentence summary of what this chapter covers, suitable for providing context to subsequent chapters"
}

## Reminders
- Each section value should be markdown content (no section title heading)
- Use {{FACT:key}} tokens to reference facts
- Stay within each section's word limits
- Do NOT repeat topics from previous chapters
- Match the style profile above`;
}

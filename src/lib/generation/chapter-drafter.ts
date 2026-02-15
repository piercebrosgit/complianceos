import { generateJSON } from '@/lib/ai/gemini';
import {
  CHAPTER_DRAFTER_SYSTEM_PROMPT,
  buildChapterDrafterPrompt,
} from '@/lib/ai/prompts/chapter-drafter';
import type {
  ChapterIntentCard,
  ChapterDraftResult,
  SectionContract,
  StyleProfile,
} from '@/types/generation';
import type { UsageContext } from '@/lib/utils/usage-logger';

export interface ChapterDrafterInput {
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
  usage?: UsageContext;
}

/**
 * Drafts ALL sections in a chapter with a single Gemini call.
 * Returns structured JSON with markdown content for each section
 * and a summary of the chapter for use in subsequent chapters.
 */
export async function draftChapter(
  input: ChapterDrafterInput
): Promise<{ result: ChapterDraftResult; promptTokens: number; completionTokens: number }> {
  const prompt = buildChapterDrafterPrompt({
    docType: input.docType,
    docTitle: input.docTitle,
    globalPrompt: input.globalPrompt,
    fullOutline: input.fullOutline,
    chapterIntentCard: input.chapterIntentCard,
    sectionsToWrite: input.sectionsToWrite,
    allocatedFacts: input.allocatedFacts,
    previousChapterSummaries: input.previousChapterSummaries,
    topicsCovered: input.topicsCovered,
    glossary: input.glossary,
    entities: input.entities,
    styleProfile: input.styleProfile,
  });

  const { data, promptTokens, completionTokens } =
    await generateJSON<ChapterDraftResult>(prompt, {
      systemInstruction: CHAPTER_DRAFTER_SYSTEM_PROMPT,
      maxOutputTokens: 32768,
      temperature: 0.7,
      usage: input.usage,
    });

  // Validate that all sections are present
  const missingSections = input.sectionsToWrite
    .filter((s) => !data.sections[s.title])
    .map((s) => s.title);

  if (missingSections.length > 0) {
    // Fill missing sections with placeholder content
    for (const title of missingSections) {
      const contract = input.sectionsToWrite.find((s) => s.title === title)?.contract;
      data.sections[title] =
        `[Content generation incomplete for this section. Please regenerate or edit manually.]`;
    }
  }

  if (!data.chapter_summary) {
    data.chapter_summary = `[Summary generation incomplete for chapter "${input.chapterIntentCard.title}". Please regenerate or edit manually.]`;
  }

  return { result: data, promptTokens, completionTokens };
}

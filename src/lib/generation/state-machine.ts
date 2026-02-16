import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { EntityMap, CrossRef, StyleProfile } from '@/types/generation';

/**
 * Updates the Document State Object (DSO) after a section has been validated.
 * Extracts new glossary terms, entities, cross-references, and style signals
 * from the validated section content and merges them into the existing DSO.
 *
 * This is pure extraction logic -- no LLM call required.
 */
export async function updateDSO(
  supabase: SupabaseClient<Database>,
  documentId: string,
  sectionContent: string,
  sectionTitle: string
): Promise<void> {
  // Fetch the current DSO
  const { data: dso, error } = await supabase
    .from('document_state_objects')
    .select('id, glossary, entities, cross_references, style_profile')
    .eq('document_id', documentId)
    .single();

  if (error || !dso) {
    throw new Error(`DSO not found for document ${documentId}: ${error?.message}`);
  }

  const currentGlossary = (dso.glossary as unknown as Record<string, string>) ?? {};
  const currentEntities = (dso.entities as unknown as EntityMap) ?? {};
  const currentCrossRefs = (dso.cross_references as unknown as CrossRef[]) ?? [];
  const currentStyle = (dso.style_profile as unknown as StyleProfile) ?? {
    tone: 'professional',
    formality: 5,
    technicalLevel: 5,
    voice: 'active',
  };

  // Extract new terms, entities, cross-refs, and style signals
  const newGlossaryTerms = extractGlossaryTerms(sectionContent, currentGlossary);
  const newEntities = extractEntities(sectionContent, currentEntities, sectionTitle);
  const newCrossRefs = extractCrossReferences(sectionContent, sectionTitle, currentCrossRefs);
  const updatedStyle = updateStyleProfile(sectionContent, currentStyle);

  // Merge into DSO
  const mergedGlossary = { ...currentGlossary, ...newGlossaryTerms };
  const mergedEntities = { ...currentEntities, ...newEntities };
  const mergedCrossRefs = deduplicateCrossRefs([...currentCrossRefs, ...newCrossRefs]);

  // Persist
  await supabase
    .from('document_state_objects')
    .update({
      glossary: JSON.parse(JSON.stringify(mergedGlossary)),
      entities: JSON.parse(JSON.stringify(mergedEntities)),
      cross_references: JSON.parse(JSON.stringify(mergedCrossRefs)),
      style_profile: JSON.parse(JSON.stringify(updatedStyle)),
    })
    .eq('id', dso.id);
}

/**
 * Updates the DSO after an entire chapter has been drafted.
 * Runs the existing extraction logic on each section's content,
 * stores the chapter summary, updates topics covered, and tracks fact usage.
 */
export async function updateDSOAfterChapter(
  supabase: SupabaseClient<Database>,
  documentId: string,
  chapterOrder: number,
  chapterTitle: string,
  chapterSummary: string,
  sectionContents: Array<{ title: string; content: string }>,
  usedFactKeys: string[]
): Promise<void> {
  // Fetch the current DSO
  const { data: dso, error } = await supabase
    .from('document_state_objects')
    .select('id, glossary, entities, cross_references, style_profile, chapter_summaries, topics_covered, fact_usage')
    .eq('document_id', documentId)
    .single();

  if (error || !dso) {
    throw new Error(`DSO not found for document ${documentId}: ${error?.message}`);
  }

  let currentGlossary = (dso.glossary as unknown as Record<string, string>) ?? {};
  let currentEntities = (dso.entities as unknown as EntityMap) ?? {};
  let currentCrossRefs = (dso.cross_references as unknown as CrossRef[]) ?? [];
  let currentStyle = (dso.style_profile as unknown as StyleProfile) ?? {
    tone: 'professional',
    formality: 5,
    technicalLevel: 5,
    voice: 'active',
  };

  // Run extraction on each section's content
  for (const section of sectionContents) {
    const newGlossaryTerms = extractGlossaryTerms(section.content, currentGlossary);
    const newEntities = extractEntities(section.content, currentEntities, section.title);
    const newCrossRefs = extractCrossReferences(section.content, section.title, currentCrossRefs);
    currentStyle = updateStyleProfile(section.content, currentStyle);

    currentGlossary = { ...currentGlossary, ...newGlossaryTerms };
    currentEntities = { ...currentEntities, ...newEntities };
    currentCrossRefs = deduplicateCrossRefs([...currentCrossRefs, ...newCrossRefs]);
  }

  // Update chapter summaries
  const chapterSummaries = (dso.chapter_summaries as unknown as Record<number, string>) ?? {};
  chapterSummaries[chapterOrder] = chapterSummary;

  // Update topics covered — extract themes from the chapter summary
  const topicsCovered = (dso.topics_covered as unknown as string[]) ?? [];
  topicsCovered.push(chapterTitle);

  // Track fact usage
  const factUsage = (dso.fact_usage as unknown as Record<string, number[]>) ?? {};
  for (const factKey of usedFactKeys) {
    if (!factUsage[factKey]) {
      factUsage[factKey] = [];
    }
    if (!factUsage[factKey].includes(chapterOrder)) {
      factUsage[factKey].push(chapterOrder);
    }
  }

  // Persist all updates
  await supabase
    .from('document_state_objects')
    .update({
      glossary: JSON.parse(JSON.stringify(currentGlossary)),
      entities: JSON.parse(JSON.stringify(currentEntities)),
      cross_references: JSON.parse(JSON.stringify(currentCrossRefs)),
      style_profile: JSON.parse(JSON.stringify(currentStyle)),
      chapter_summaries: JSON.parse(JSON.stringify(chapterSummaries)),
      topics_covered: JSON.parse(JSON.stringify(topicsCovered)),
      fact_usage: JSON.parse(JSON.stringify(factUsage)),
    })
    .eq('id', dso.id);
}

/**
 * Extracts definitions and defined terms from content.
 * Looks for patterns like:
 *   - "Term" refers to / means / is defined as
 *   - **Term**: definition
 *   - Term (abbreviation)
 */
function extractGlossaryTerms(
  content: string,
  existingGlossary: Record<string, string>
): Record<string, string> {
  const newTerms: Record<string, string> = {};

  // Pattern 1: **Term**: definition (Markdown bold definitions)
  const boldDefPattern = /\*\*([A-Z][A-Za-z\s]{1,40})\*\*:\s*([^.\n]+\.?)/g;
  let match: RegExpExecArray | null;

  while ((match = boldDefPattern.exec(content)) !== null) {
    const term = match[1].trim();
    const definition = match[2].trim();
    if (term && definition && !existingGlossary[term] && definition.length > 10) {
      newTerms[term] = definition;
    }
  }

  // Pattern 2: "Term" refers to / means / is defined as
  const defPattern = /[""]([A-Z][A-Za-z\s]{1,40})[""]?\s+(?:refers to|means|is defined as|is)\s+([^.\n]+\.?)/gi;
  while ((match = defPattern.exec(content)) !== null) {
    const term = match[1].trim();
    const definition = match[2].trim();
    if (term && definition && !existingGlossary[term] && !newTerms[term] && definition.length > 10) {
      newTerms[term] = definition;
    }
  }

  // Pattern 3: Acronyms - "Full Name (ABBR)"
  const acronymPattern = /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\s+\(([A-Z]{2,6})\)/g;
  while ((match = acronymPattern.exec(content)) !== null) {
    const fullName = match[1].trim();
    const acronym = match[2].trim();
    if (!existingGlossary[acronym] && !newTerms[acronym]) {
      newTerms[acronym] = fullName;
    }
  }

  return newTerms;
}

/**
 * Extracts named entities from content.
 * Identifies proper nouns, organizations, locations, and technical terms
 * that appear to be significant to the document.
 */
function extractEntities(
  content: string,
  existingEntities: EntityMap,
  sectionTitle: string
): EntityMap {
  const newEntities: EntityMap = {};

  // Pattern: Capitalized multi-word names (likely proper nouns / org names)
  // Must appear at least twice to be considered significant
  const properNounPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;
  const nameOccurrences = new Map<string, number>();
  let match: RegExpExecArray | null;

  while ((match = properNounPattern.exec(content)) !== null) {
    const name = match[1].trim();
    // Filter out common sentence starters and headings
    if (name.length > 3 && !isCommonPhrase(name)) {
      nameOccurrences.set(name, (nameOccurrences.get(name) ?? 0) + 1);
    }
  }

  for (const [name, count] of nameOccurrences) {
    if (count >= 2 && !existingEntities[name]) {
      newEntities[name] = {
        type: classifyEntity(name, content),
        properties: {},
        firstOccurrence: sectionTitle,
      };
    }
  }

  // Pattern: Email addresses
  const emailPattern = /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,})\b/g;
  while ((match = emailPattern.exec(content)) !== null) {
    const email = match[1];
    if (!existingEntities[email]) {
      newEntities[email] = {
        type: 'email',
        properties: {},
        firstOccurrence: sectionTitle,
      };
    }
  }

  // Pattern: URLs
  const urlPattern = /https?:\/\/[^\s<>"{}|\\^`[\]]+/g;
  while ((match = urlPattern.exec(content)) !== null) {
    const url = match[0];
    try {
      const hostname = new URL(url).hostname;
      if (!existingEntities[hostname]) {
        newEntities[hostname] = {
          type: 'website',
          properties: { url },
          firstOccurrence: sectionTitle,
        };
      }
    } catch {
      // Invalid URL, skip
    }
  }

  return newEntities;
}

/**
 * Extracts cross-references between sections from content.
 * Looks for patterns that reference other sections:
 *   - "as discussed in [Section Name]"
 *   - "see [Section Name]"
 *   - "refer to [Section Name]"
 */
function extractCrossReferences(
  content: string,
  currentSectionTitle: string,
  existing: CrossRef[]
): CrossRef[] {
  const newRefs: CrossRef[] = [];

  const refPatterns = [
    /(?:as (?:discussed|mentioned|described|outlined) in)\s+(?:the\s+)?[""]?([^"".\n,]+)[""]?/gi,
    /(?:see|refer to|referenced in)\s+(?:the\s+)?[""]?([^"".\n,]+)[""]?/gi,
    /(?:in the)\s+[""]([^""]+)[""]\s+(?:section|chapter)/gi,
  ];

  for (const pattern of refPatterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(content)) !== null) {
      const referencedSection = match[1].trim();
      // Avoid self-references and very short matches
      if (
        referencedSection.length > 2 &&
        referencedSection !== currentSectionTitle &&
        !existing.some(
          (r) =>
            r.fromSection === currentSectionTitle &&
            r.toSection === referencedSection
        )
      ) {
        newRefs.push({
          fromSection: currentSectionTitle,
          toSection: referencedSection,
          reference: match[0].trim(),
        });
      }
    }
  }

  return newRefs;
}

/**
 * Updates the style profile based on signals from the new section content.
 * Adjusts formality, technical level, and voice based on content analysis.
 */
function updateStyleProfile(
  content: string,
  currentStyle: StyleProfile
): StyleProfile {
  const words = content.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  if (wordCount === 0) return currentStyle;

  // Measure average sentence length (proxy for formality)
  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgSentenceLength = sentences.length > 0 ? wordCount / sentences.length : 15;

  // Measure technical density (percentage of long/complex words)
  const longWords = words.filter((w) => w.length > 8).length;
  const technicalDensity = longWords / wordCount;

  // Detect passive voice usage
  const passivePatterns = /\b(?:is|are|was|were|been|being)\s+(?:\w+ed|built|done|made|shown|known|given|taken)\b/gi;
  const passiveMatches = content.match(passivePatterns) ?? [];
  const passiveRatio = passiveMatches.length / Math.max(sentences.length, 1);

  // Compute new signals (on 1-10 scale)
  const formalitySignal = Math.min(10, Math.max(1, Math.round(avgSentenceLength / 3)));
  const technicalSignal = Math.min(10, Math.max(1, Math.round(technicalDensity * 50)));
  const voice = passiveRatio > 0.3 ? 'passive' : 'active';

  // Weighted average with existing style (existing gets more weight for stability)
  const weight = 0.7; // Weight for existing style
  const newFormality = Math.round(currentStyle.formality * weight + formalitySignal * (1 - weight));
  const newTechnical = Math.round(
    currentStyle.technicalLevel * weight + technicalSignal * (1 - weight)
  );

  return {
    tone: currentStyle.tone, // Tone is set during planning, not changed per-section
    formality: Math.min(10, Math.max(1, newFormality)),
    technicalLevel: Math.min(10, Math.max(1, newTechnical)),
    voice: currentStyle.voice === voice ? voice : currentStyle.voice, // Only change if consistent
  };
}

/**
 * Removes duplicate cross-references.
 */
function deduplicateCrossRefs(refs: CrossRef[]): CrossRef[] {
  const seen = new Set<string>();
  return refs.filter((ref) => {
    const key = `${ref.fromSection}::${ref.toSection}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Classifies a named entity into a type based on context clues.
 */
function classifyEntity(name: string, content: string): string {
  const surroundingText = getSurroundingText(name, content, 100).toLowerCase();

  if (/\b(?:inc|corp|ltd|llc|company|organization|group|foundation|institute)\b/.test(surroundingText)) {
    return 'organization';
  }
  if (/\b(?:city|country|state|region|located in|based in|headquarters)\b/.test(surroundingText)) {
    return 'location';
  }
  if (/\b(?:ceo|cto|director|manager|author|dr|mr|mrs|ms|professor)\b/.test(surroundingText)) {
    return 'person';
  }
  if (/\b(?:product|platform|software|tool|application|service|system)\b/.test(surroundingText)) {
    return 'product';
  }
  if (/\b(?:standard|protocol|framework|specification|regulation|law|act)\b/.test(surroundingText)) {
    return 'standard';
  }

  return 'other';
}

/**
 * Gets the text surrounding the first occurrence of a term.
 */
function getSurroundingText(term: string, content: string, charRadius: number): string {
  const idx = content.indexOf(term);
  if (idx === -1) return '';
  const start = Math.max(0, idx - charRadius);
  const end = Math.min(content.length, idx + term.length + charRadius);
  return content.substring(start, end);
}

/**
 * Filters out common English phrases that aren't named entities.
 */
function isCommonPhrase(phrase: string): boolean {
  const common = new Set([
    'The End',
    'In This',
    'For Example',
    'In Addition',
    'On The',
    'As Such',
    'In Order',
    'At The',
    'To The',
    'Of The',
    'For The',
    'By The',
    'With The',
    'From The',
    'This Section',
    'Next Section',
    'Key Points',
    'In Summary',
    'In Conclusion',
    'Table Of Contents',
    'Executive Summary',
  ]);

  return common.has(phrase);
}

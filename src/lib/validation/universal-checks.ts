import type { ValidationCheck } from '@/types/generation';
import { generateJSON } from '@/lib/ai/gemini';
import {
  TONE_CONSISTENCY_SYSTEM_PROMPT,
  buildToneConsistencyPrompt,
  THEMATIC_REPETITION_SYSTEM_PROMPT,
  buildThematicRepetitionPrompt,
  COHERENCE_SYSTEM_PROMPT,
  buildCoherencePrompt,
  PROSE_QUALITY_SYSTEM_PROMPT,
  buildProseQualityPrompt,
} from '@/lib/ai/prompts/validator';

// ---------------------------------------------------------------------------
// Check: Duplication Detection
// Finds repeated sentences/paragraphs across sections using Jaccard similarity.
// ---------------------------------------------------------------------------

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const word of a) {
    if (b.has(word)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Splits text into sentence-like chunks for duplication comparison.
 * Splits on sentence boundaries (. ! ?) followed by whitespace.
 */
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 40);
}

export interface DuplicationMatch {
  sectionA: string;
  sectionAId?: string;
  sectionB: string;
  sectionBId?: string;
  similarity: number;
  textA: string;
  textB: string;
}

/**
 * Cross-section duplication check.
 * Compares sentence-level word sets across all sections.
 * Returns a document-level ValidationCheck.
 */
export function checkDuplication(
  sections: Array<{ id: string; title: string; content: string }>
): ValidationCheck {
  const THRESHOLD = 0.95;
  const matches: DuplicationMatch[] = [];

  // Build per-section sentence list
  const sectionSentences = sections.map((s) => ({
    id: s.id,
    title: s.title,
    sentences: splitSentences(s.content).map((text) => ({
      text,
      tokens: tokenize(text),
    })),
  }));

  for (let i = 0; i < sectionSentences.length; i++) {
    for (let j = i + 1; j < sectionSentences.length; j++) {
      const a = sectionSentences[i];
      const b = sectionSentences[j];
      for (const sentA of a.sentences) {
        if (sentA.tokens.size < 8) continue;
        for (const sentB of b.sentences) {
          if (sentB.tokens.size < 8) continue;
          const sim = jaccardSimilarity(sentA.tokens, sentB.tokens);
          if (sim >= THRESHOLD) {
            matches.push({
              sectionA: a.title,
              sectionAId: a.id,
              sectionB: b.title,
              sectionBId: b.id,
              similarity: Math.round(sim * 100) / 100,
              textA: sentA.text.slice(0, 120),
              textB: sentB.text.slice(0, 120),
            });
          }
        }
      }
    }
  }

  return {
    name: 'duplication',
    passed: matches.length === 0,
    severity: 'warning',
    message:
      matches.length === 0
        ? 'No duplicated content found across sections'
        : `${matches.length} duplicated passage(s) found across sections`,
    details: { matches },
  };
}

// ---------------------------------------------------------------------------
// Check: Structure
// Detects empty sections, very short/long sections, and heading depth jumps.
// ---------------------------------------------------------------------------

export interface StructureIssue {
  sectionId?: string;
  sectionTitle: string;
  issue: string;
  severity: 'error' | 'warning';
}

export function checkStructure(
  sections: Array<{ id?: string; title: string; content: string; depth: number }>
): ValidationCheck {
  const issues: StructureIssue[] = [];

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const wordCount = section.content.split(/\s+/).filter(Boolean).length;
    const hasChildren = i + 1 < sections.length && sections[i + 1].depth > section.depth;

    if (wordCount === 0 && !hasChildren) {
      issues.push({
        sectionId: section.id,
        sectionTitle: section.title,
        issue: 'Section is empty',
        severity: 'error',
      });
    }

    // Check heading depth jumps (e.g., h1 -> h4 without h2/h3)
    if (i > 0) {
      const prevDepth = sections[i - 1].depth;
      const currDepth = section.depth;
      if (currDepth > prevDepth + 1) {
        issues.push({
          sectionId: section.id,
          sectionTitle: section.title,
          issue: `Heading depth jumps from level ${prevDepth} to ${currDepth} (skips ${currDepth - prevDepth - 1} level(s))`,
          severity: 'warning',
        });
      }
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'error');

  return {
    name: 'structure',
    passed: issues.length === 0,
    severity: hasErrors ? 'error' : 'warning',
    message:
      issues.length === 0
        ? 'Document structure looks good'
        : `${issues.length} structural issue(s) found`,
    details: { issues },
  };
}

// ---------------------------------------------------------------------------
// Check: Section Length
// Flags sections below a configurable min or above a configurable max word count.
// ---------------------------------------------------------------------------

export function checkSectionLength(
  sections: Array<{ id?: string; title: string; content: string; depth: number }>,
  options: { minWords: number; maxWords: number }
): ValidationCheck {
  const issues: StructureIssue[] = [];

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const wordCount = section.content.split(/\s+/).filter(Boolean).length;
    const hasChildren = i + 1 < sections.length && sections[i + 1].depth > section.depth;

    // Skip empty sections (handled by structure check) and parent sections
    if (wordCount === 0 || hasChildren) continue;

    if (wordCount < options.minWords) {
      issues.push({
        sectionId: section.id,
        sectionTitle: section.title,
        issue: `Section is very short (${wordCount} words, minimum ${options.minWords})`,
        severity: 'warning',
      });
    } else if (wordCount > options.maxWords) {
      issues.push({
        sectionId: section.id,
        sectionTitle: section.title,
        issue: `Section is very long (${wordCount} words, maximum ${options.maxWords})`,
        severity: 'warning',
      });
    }
  }

  return {
    name: 'section_length',
    passed: issues.length === 0,
    severity: 'warning',
    message:
      issues.length === 0
        ? 'All sections are within the word count range'
        : `${issues.length} section(s) outside word count range`,
    details: { issues },
  };
}

// ---------------------------------------------------------------------------
// Check: Incomplete Content
// Scans for TBD/WIP/FIXME markers, trailing ..., empty links, unclosed parens.
// ---------------------------------------------------------------------------

const INCOMPLETE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\.{3,}\s*$/m, label: 'Trailing ellipsis (...)' },
  { pattern: /\bTBD\b/i, label: 'TBD marker' },
  { pattern: /\bWIP\b/i, label: 'WIP marker' },
  { pattern: /\bFIXME\b/i, label: 'FIXME marker' },
  { pattern: /\bXXX\b/, label: 'XXX marker' },
  { pattern: /\bTODO\b/i, label: 'TODO marker' },
  { pattern: /\[.*?\]\(\s*\)/, label: 'Empty link []()' },
];

export interface IncompleteContentMatch {
  sectionId?: string;
  sectionTitle: string;
  label: string;
  match: string;
}

export function checkIncompleteContent(
  sections: Array<{ id?: string; title: string; content: string }>
): ValidationCheck {
  const found: IncompleteContentMatch[] = [];

  for (const section of sections) {
    for (const { pattern, label } of INCOMPLETE_PATTERNS) {
      const match = section.content.match(pattern);
      if (match) {
        found.push({
          sectionId: section.id,
          sectionTitle: section.title,
          label,
          match: match[0].slice(0, 80),
        });
      }
    }

    // Check for unclosed parentheticals
    const openParens = (section.content.match(/\(/g) || []).length;
    const closeParens = (section.content.match(/\)/g) || []).length;
    if (openParens > closeParens) {
      found.push({
        sectionId: section.id,
        sectionTitle: section.title,
        label: 'Unclosed parenthetical',
        match: `${openParens - closeParens} unclosed parenthesis(es)`,
      });
    }

    const openBrackets = (section.content.match(/\[/g) || []).length;
    const closeBrackets = (section.content.match(/\]/g) || []).length;
    if (openBrackets > closeBrackets) {
      found.push({
        sectionId: section.id,
        sectionTitle: section.title,
        label: 'Unclosed bracket',
        match: `${openBrackets - closeBrackets} unclosed bracket(s)`,
      });
    }
  }

  return {
    name: 'incomplete_content',
    passed: found.length === 0,
    severity: found.length === 0 ? 'info' : 'warning',
    message:
      found.length === 0
        ? 'No incomplete content markers found'
        : `${found.length} incomplete content marker(s) found`,
    details: { found },
  };
}

// ---------------------------------------------------------------------------
// Check: Lazy Writing
// Pattern-matching check that flags vague, filler, or self-referential phrases.
// ---------------------------------------------------------------------------

const LAZY_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bas (discussed|mentioned|noted|described|stated) (above|previously|earlier|before)\b/i, label: 'Back-reference filler' },
  { pattern: /\b(etc\.|and so on|and so forth)\b/i, label: 'Trailing vagueness' },
  { pattern: /\b(various|several|many|some|numerous)\b(?!\s+(of the|specific|distinct))/i, label: 'Vague quantifier' },
  { pattern: /\b(it is|it should be) (worth noting|important to note|noted) that\b/i, label: 'Filler phrasing' },
  { pattern: /\b(obviously|clearly|needless to say|of course)\b/i, label: 'Assumed knowledge' },
  { pattern: /\b(things|stuff|aspects|elements)\b/i, label: 'Vague noun' },
  { pattern: /\bgoing forward\b/i, label: 'Corporate filler' },
  { pattern: /\bin order to\b/i, label: 'Wordy phrasing (use "to")' },
];

export interface LazyWritingMatch {
  sectionId?: string;
  sectionTitle: string;
  label: string;
  match: string;
}

export function checkLazyWriting(
  sections: Array<{ id?: string; title: string; content: string }>
): ValidationCheck {
  const found: LazyWritingMatch[] = [];

  for (const section of sections) {
    for (const { pattern, label } of LAZY_PATTERNS) {
      const match = section.content.match(pattern);
      if (match) {
        found.push({
          sectionId: section.id,
          sectionTitle: section.title,
          label,
          match: match[0].slice(0, 80),
        });
      }
    }
  }

  return {
    name: 'lazy_writing',
    passed: found.length === 0,
    severity: found.length === 0 ? 'info' : 'warning',
    message:
      found.length === 0
        ? 'No lazy writing patterns found'
        : `${found.length} lazy writing pattern(s) found`,
    details: { found },
  };
}

// ---------------------------------------------------------------------------
// Check: Cross-Reference Integrity
// Scans for internal references and validates referenced sections exist.
// ---------------------------------------------------------------------------

const REF_PATTERNS = [
  /(?:see|refer to|as (?:described|discussed|outlined) in)\s+(?:the\s+)?["']?([^"'\n,.)]+?)["']?\s+section/gi,
  /(?:see|refer to)\s+(?:section\s+)?["']([^"'\n]+?)["']/gi,
];

export interface CrossReferenceMatch {
  sectionId?: string;
  sectionTitle: string;
  label: string;
  match: string;
}

export function checkCrossReferences(
  sections: Array<{ id?: string; title: string; content: string }>
): ValidationCheck {
  const found: CrossReferenceMatch[] = [];
  const sectionTitles = sections.map((s) => s.title.toLowerCase());

  for (const section of sections) {
    for (const pattern of REF_PATTERNS) {
      // Reset lastIndex for global patterns
      pattern.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(section.content)) !== null) {
        const referencedName = match[1]?.trim();
        if (!referencedName) continue;

        const refLower = referencedName.toLowerCase();
        const exists = sectionTitles.some(
          (t) => t.includes(refLower) || refLower.includes(t)
        );

        if (!exists) {
          found.push({
            sectionId: section.id,
            sectionTitle: section.title,
            label: 'Broken reference',
            match: `Reference to "${referencedName}" — section not found`,
          });
        }
      }
    }
  }

  return {
    name: 'cross_references',
    passed: found.length === 0,
    severity: found.length === 0 ? 'info' : 'warning',
    message:
      found.length === 0
        ? 'All cross-references are valid'
        : `${found.length} broken cross-reference(s) found`,
    details: { found },
  };
}

// ---------------------------------------------------------------------------
// Check: Tone Consistency (LLM)
// Sends sampled sections to Gemini to detect formality shifts, voice changes,
// and technical level swings — inferred from the document itself (no DSO needed).
// ---------------------------------------------------------------------------

export interface ToneIssue {
  sectionTitle: string;
  issue: string;
  severity: 'error' | 'warning';
  suggestion: string;
}

interface ToneConsistencyResponse {
  consistent: boolean;
  issues: Array<{
    sectionTitle: string;
    issue: string;
    severity: 'error' | 'warning';
    suggestion: string;
  }>;
  overallTone: string;
}

export async function checkToneConsistency(
  sections: Array<{ title: string; content: string }>,
  options?: { apiKey?: string }
): Promise<{
  check: ValidationCheck;
  tokenUsage: { promptTokens: number; completionTokens: number };
}> {
  // Cap at ~10 sections to stay within token budget
  const sampled = sections.length > 10
    ? sections.filter((_, i) => i % Math.ceil(sections.length / 10) === 0).slice(0, 10)
    : sections;

  const prompt = buildToneConsistencyPrompt(sampled);

  const { data, promptTokens, completionTokens } =
    await generateJSON<ToneConsistencyResponse>(prompt, {
      systemInstruction: TONE_CONSISTENCY_SYSTEM_PROMPT,
      maxOutputTokens: 4096,
      temperature: 0.2,
      ...(options?.apiKey ? { apiKey: options.apiKey } : {}),
    });

  const check: ValidationCheck = {
    name: 'tone_consistency',
    passed: data.consistent,
    severity: data.issues.some((i) => i.severity === 'error') ? 'error' : 'warning',
    message: data.consistent
      ? `Tone is consistent (${data.overallTone})`
      : `${data.issues.length} tone inconsistency issue(s) found`,
    details: {
      issues: data.issues,
      overallTone: data.overallTone,
    },
  };

  return { check, tokenUsage: { promptTokens, completionTokens } };
}

// ---------------------------------------------------------------------------
// Check: Thematic Repetition (LLM)
// Identifies repeated themes, arguments, or points across sections.
// ---------------------------------------------------------------------------

interface ThematicRepetitionResponse {
  hasRepetition: boolean;
  repeatedThemes: Array<{
    sectionA: string;
    sectionB: string;
    theme: string;
    severity: 'warning';
  }>;
  sectionSummaries: Array<{ title: string; keyPoint: string }>;
}

export async function checkThematicRepetition(
  sections: Array<{ title: string; content: string }>,
  options?: { apiKey?: string }
): Promise<{
  check: ValidationCheck;
  tokenUsage: { promptTokens: number; completionTokens: number };
}> {
  const sampled = sections.length > 10
    ? sections.filter((_, i) => i % Math.ceil(sections.length / 10) === 0).slice(0, 10)
    : sections;

  const prompt = buildThematicRepetitionPrompt(sampled);

  const { data, promptTokens, completionTokens } =
    await generateJSON<ThematicRepetitionResponse>(prompt, {
      systemInstruction: THEMATIC_REPETITION_SYSTEM_PROMPT,
      maxOutputTokens: 4096,
      temperature: 0.2,
      ...(options?.apiKey ? { apiKey: options.apiKey } : {}),
    });

  const check: ValidationCheck = {
    name: 'thematic_repetition',
    passed: !data.hasRepetition,
    severity: 'warning',
    message: data.hasRepetition
      ? `${data.repeatedThemes.length} repeated theme(s) found across sections`
      : 'No thematic repetition detected',
    details: {
      repeatedThemes: data.repeatedThemes,
      sectionSummaries: data.sectionSummaries,
    },
  };

  return { check, tokenUsage: { promptTokens, completionTokens } };
}

// ---------------------------------------------------------------------------
// Check: Coherence (LLM)
// Verifies all sections stay aligned with the document's purpose.
// ---------------------------------------------------------------------------

interface CoherenceResponse {
  coherent: boolean;
  documentPurpose: string;
  issues: Array<{
    sectionTitle: string;
    issue: string;
    severity: 'error' | 'warning';
    suggestion: string;
  }>;
}

export async function checkCoherence(
  title: string,
  sections: Array<{ title: string; content: string }>,
  options?: { apiKey?: string }
): Promise<{
  check: ValidationCheck;
  tokenUsage: { promptTokens: number; completionTokens: number };
}> {
  const sampled = sections.length > 10
    ? sections.filter((_, i) => i % Math.ceil(sections.length / 10) === 0).slice(0, 10)
    : sections;

  const prompt = buildCoherencePrompt(title, sampled);

  const { data, promptTokens, completionTokens } =
    await generateJSON<CoherenceResponse>(prompt, {
      systemInstruction: COHERENCE_SYSTEM_PROMPT,
      maxOutputTokens: 4096,
      temperature: 0.2,
      ...(options?.apiKey ? { apiKey: options.apiKey } : {}),
    });

  const check: ValidationCheck = {
    name: 'coherence',
    passed: data.coherent,
    severity: data.issues.some((i) => i.severity === 'error') ? 'error' : 'warning',
    message: data.coherent
      ? `All sections are coherent (${data.documentPurpose})`
      : `${data.issues.length} coherence issue(s) found`,
    details: {
      issues: data.issues,
      documentPurpose: data.documentPurpose,
    },
  };

  return { check, tokenUsage: { promptTokens, completionTokens } };
}

// ---------------------------------------------------------------------------
// Check: Prose Quality (LLM)
// Evaluates readability and writing quality per section.
// ---------------------------------------------------------------------------

interface ProseQualityResponse {
  overallQuality: 'good' | 'fair' | 'poor';
  issues: Array<{
    sectionTitle: string;
    issue: string;
    severity: 'error' | 'warning';
    category: 'passive_voice' | 'complexity' | 'jargon' | 'readability';
    suggestion: string;
  }>;
}

export async function checkProseQuality(
  sections: Array<{ title: string; content: string }>,
  options?: { apiKey?: string }
): Promise<{
  check: ValidationCheck;
  tokenUsage: { promptTokens: number; completionTokens: number };
}> {
  const sampled = sections.length > 10
    ? sections.filter((_, i) => i % Math.ceil(sections.length / 10) === 0).slice(0, 10)
    : sections;

  const prompt = buildProseQualityPrompt(sampled);

  const { data, promptTokens, completionTokens } =
    await generateJSON<ProseQualityResponse>(prompt, {
      systemInstruction: PROSE_QUALITY_SYSTEM_PROMPT,
      maxOutputTokens: 4096,
      temperature: 0.2,
      ...(options?.apiKey ? { apiKey: options.apiKey } : {}),
    });

  const check: ValidationCheck = {
    name: 'prose_quality',
    passed: data.overallQuality === 'good',
    severity: data.issues.some((i) => i.severity === 'error') ? 'error' : 'warning',
    message: data.overallQuality === 'good'
      ? 'Prose quality is good'
      : `${data.issues.length} prose quality issue(s) found (overall: ${data.overallQuality})`,
    details: {
      issues: data.issues,
      overallQuality: data.overallQuality,
    },
  };

  return { check, tokenUsage: { promptTokens, completionTokens } };
}

import type { ValidationCheck } from '@/types/generation';
import { generateJSON } from '@/lib/ai/gemini';
import {
  TONE_CONSISTENCY_SYSTEM_PROMPT,
  buildToneConsistencyPrompt,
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
  const MIN_WORDS = 50;
  const MAX_WORDS = 3000;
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
    } else if (wordCount < MIN_WORDS && !hasChildren) {
      issues.push({
        sectionId: section.id,
        sectionTitle: section.title,
        issue: `Section is very short (${wordCount} words, minimum ${MIN_WORDS})`,
        severity: 'warning',
      });
    } else if (wordCount > MAX_WORDS) {
      issues.push({
        sectionId: section.id,
        sectionTitle: section.title,
        issue: `Section is very long (${wordCount} words, maximum ${MAX_WORDS})`,
        severity: 'warning',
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

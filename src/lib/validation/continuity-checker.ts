import { generateContent } from '@/lib/ai/gemini';
import { buildContinuityPrompt } from '@/lib/ai/prompts/continuity';
import type { DSOSummary, ContinuityCheckResult, ContinuityIssue } from '@/types/generation';

export async function checkContinuity(
  sectionContent: string,
  sectionTitle: string,
  dso: DSOSummary,
  geminiApiKey: string
): Promise<ContinuityCheckResult> {
  const prompt = buildContinuityPrompt({
    sectionTitle,
    sectionContent,
    glossary: dso.glossary,
    entities: dso.entities as Record<string, { type: string; properties: Record<string, string> }>,
    crossReferences: dso.crossRefs,
    styleProfile: dso.styleFingerprint,
    facts: [],
    researchSummary: '',
  });

  try {
    const response = await generateContent(prompt, { apiKey: geminiApiKey });

    // Parse the response - expecting structured feedback
    const issues = parseContinuityResponse(response.text);

    return {
      passed: issues.filter((i) => i.severity === 'error').length === 0,
      issues,
    };
  } catch (error) {
    console.error('Continuity check failed:', error);
    // On failure, pass with a warning
    return {
      passed: true,
      issues: [
        {
          type: 'forgotten_context',
          severity: 'warning',
          description: 'Continuity check could not be completed due to an error.',
          suggestion: 'Review the section manually for consistency.',
        },
      ],
    };
  }
}

function parseContinuityResponse(response: string): ContinuityIssue[] {
  const issues: ContinuityIssue[] = [];

  // Try to parse as JSON first
  try {
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item.type && item.description) {
            issues.push({
              type: validateIssueType(item.type),
              severity: item.severity === 'error' ? 'error' : 'warning',
              description: String(item.description),
              suggestion: String(item.suggestion || ''),
            });
          }
        }
        return issues;
      }
    }
  } catch {
    // Fall through to text parsing
  }

  // Text-based parsing fallback
  const lines = response.split('\n').filter((l) => l.trim());

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (lower.includes('no issues') || lower.includes('all consistent') || lower.includes('pass')) {
      continue;
    }

    if (lower.includes('contradict')) {
      issues.push({
        type: 'contradiction',
        severity: 'error',
        description: line.trim(),
        suggestion: 'Review and correct the contradicting statements.',
      });
    } else if (lower.includes('terminolog') || lower.includes('term ')) {
      issues.push({
        type: 'terminology_drift',
        severity: 'warning',
        description: line.trim(),
        suggestion: 'Use consistent terminology throughout the document.',
      });
    } else if (lower.includes('tone') || lower.includes('style')) {
      issues.push({
        type: 'tone_shift',
        severity: 'warning',
        description: line.trim(),
        suggestion: 'Adjust tone to match the established style.',
      });
    } else if (lower.includes('forgot') || lower.includes('missing') || lower.includes('context')) {
      issues.push({
        type: 'forgotten_context',
        severity: 'warning',
        description: line.trim(),
        suggestion: 'Reference relevant prior content.',
      });
    } else if (lower.includes('fact') || lower.includes('incorrect') || lower.includes('inaccurate')) {
      issues.push({
        type: 'factual_error',
        severity: 'error',
        description: line.trim(),
        suggestion: 'Verify and correct factual claims.',
      });
    }
  }

  return issues;
}

function validateIssueType(type: string): ContinuityIssue['type'] {
  const validTypes: ContinuityIssue['type'][] = [
    'contradiction',
    'forgotten_context',
    'terminology_drift',
    'tone_shift',
    'factual_error',
  ];

  if (validTypes.includes(type as ContinuityIssue['type'])) {
    return type as ContinuityIssue['type'];
  }

  return 'forgotten_context';
}

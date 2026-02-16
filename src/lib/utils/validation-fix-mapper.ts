/**
 * Maps validation check names to AI inline actions and custom instructions.
 */

export interface FixAction {
  action: 'rewrite' | 'expand' | 'shorten' | 'fix_grammar' | 'change_tone' | 'custom';
  instruction: string;
}

/**
 * Given a validation check name and its details/message, returns an appropriate
 * AI fix action and instruction for the inline AI endpoint.
 */
export function mapCheckToFix(
  checkName: string,
  message: string,
  details?: unknown
): FixAction {
  switch (checkName) {
    case 'structure': {
      const lower = message.toLowerCase();
      const isTooLong = lower.includes('too long') ||
        lower.includes('very long') ||
        lower.includes('exceeds');
      if (isTooLong) {
        return { action: 'shorten', instruction: 'Shorten this section to be more concise while preserving all key points.' };
      }
      return { action: 'expand', instruction: 'Expand this section with more detail and explanation.' };
    }

    case 'negative_constraints':
      return {
        action: 'custom',
        instruction: 'Replace all placeholders, stubs, TODO markers, and template text with real, substantive content that fits the context of the section.',
      };

    case 'incomplete_content':
      return {
        action: 'expand',
        instruction: 'Complete all incomplete sentences, fill in missing content markers, and expand any truncated passages.',
      };

    case 'tone_consistency': {
      const toneDetails = details as { dominantTone?: string } | undefined;
      const tone = toneDetails?.dominantTone ?? 'professional';
      return {
        action: 'change_tone',
        instruction: `Rewrite to match a consistent ${tone} tone throughout.`,
      };
    }

    case 'duplication':
      return {
        action: 'rewrite',
        instruction: 'Rewrite this content to be unique and avoid repeating ideas or phrasing found elsewhere in the document.',
      };

    case 'continuity':
      return {
        action: 'custom',
        instruction: 'Fix any contradictions, terminology inconsistencies, and factual errors while maintaining consistency with the rest of the document.',
      };

    case 'required_terms': {
      const termsDetails = details as { missing?: string[] } | undefined;
      const missing = termsDetails?.missing ?? [];
      return {
        action: 'custom',
        instruction: missing.length > 0
          ? `Naturally incorporate the following required terms into the content: ${missing.join(', ')}`
          : 'Ensure all required terms are naturally incorporated into the content.',
      };
    }

    case 'word_count': {
      const isTooShort = message.toLowerCase().includes('below') ||
        message.toLowerCase().includes('under') ||
        message.toLowerCase().includes('short');
      if (isTooShort) {
        return { action: 'expand', instruction: 'Expand this section to meet the minimum word count with substantive content.' };
      }
      return { action: 'shorten', instruction: 'Shorten this section to stay within the maximum word count while preserving key points.' };
    }

    default:
      return {
        action: 'custom',
        instruction: `Fix the following issue: ${message}`,
      };
  }
}

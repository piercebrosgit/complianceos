import type { ValidationCheck } from '@/types/generation';

// Check 1: Negative Constraints - scan for refusal patterns, placeholders
const REFUSAL_PATTERNS = [
  /I cannot|I can't|I'm unable to|As an AI/i,
  /\[insert .+?\]/i,
  /\[TODO\]/i,
  /\[placeholder\]/i,
  /lorem ipsum/i,
  /\[your .+? here\]/i,
];

export function checkNegativeConstraints(content: string): ValidationCheck {
  const found: string[] = [];
  for (const pattern of REFUSAL_PATTERNS) {
    const match = content.match(pattern);
    if (match) found.push(match[0]);
  }

  return {
    name: 'negative_constraints',
    passed: found.length === 0,
    severity: 'error',
    message:
      found.length === 0
        ? 'No refusal patterns or placeholders found'
        : `Found ${found.length} issue(s): ${found.join(', ')}`,
    details: { found },
  };
}

// Check 2: Reserved Token Integrity - {{FACT:*}} and {{REF:*}} resolve
export function checkReservedTokens(
  content: string,
  validFactKeys: string[]
): ValidationCheck {
  const factTokens = content.match(/\{\{FACT:(\w+)\}\}/g) || [];
  const unresolvedFacts: string[] = [];

  for (const token of factTokens) {
    const key = token.replace('{{FACT:', '').replace('}}', '');
    if (!validFactKeys.includes(key)) {
      unresolvedFacts.push(key);
    }
  }

  return {
    name: 'reserved_tokens',
    passed: unresolvedFacts.length === 0,
    severity: 'warning',
    message:
      unresolvedFacts.length === 0
        ? 'All fact tokens resolve correctly'
        : `${unresolvedFacts.length} unresolved fact token(s): ${unresolvedFacts.join(', ')}`,
    details: { unresolvedFacts },
  };
}

// Check 3: Citation Integrity - [ID:Index] patterns map to valid source_chunks
export function checkCitationIntegrity(
  content: string,
  validChunkIds: string[]
): ValidationCheck {
  const citations = content.match(/\[([a-f0-9-]+):(\d+)\]/g) || [];
  const invalidCitations: string[] = [];

  for (const cite of citations) {
    const match = cite.match(/\[([a-f0-9-]+):(\d+)\]/);
    if (match && !validChunkIds.includes(match[1])) {
      invalidCitations.push(cite);
    }
  }

  return {
    name: 'citation_integrity',
    passed: invalidCitations.length === 0,
    severity: 'warning',
    message:
      invalidCitations.length === 0
        ? 'All citations are valid'
        : `${invalidCitations.length} invalid citation(s)`,
    details: { invalidCitations },
  };
}

// Check 4: Required Terms Coverage
export function checkRequiredTerms(
  content: string,
  requiredTerms: string[]
): ValidationCheck {
  const missingTerms: string[] = [];
  const contentLower = content.toLowerCase();

  for (const term of requiredTerms) {
    if (!contentLower.includes(term.toLowerCase())) {
      missingTerms.push(term);
    }
  }

  return {
    name: 'required_terms',
    passed: missingTerms.length === 0,
    severity: 'warning',
    message:
      missingTerms.length === 0
        ? 'All required terms present'
        : `Missing terms: ${missingTerms.join(', ')}`,
    details: { missingTerms },
  };
}

// Check 5: Fact Integrity - secret facts not leaked, fact keys valid
export function checkFactIntegrity(
  content: string,
  hiddenFacts: Array<{ key: string; value: string }>
): ValidationCheck {
  const leakedFacts: string[] = [];

  for (const fact of hiddenFacts) {
    if (content.includes(fact.value)) {
      leakedFacts.push(fact.key);
    }
  }

  return {
    name: 'fact_integrity',
    passed: leakedFacts.length === 0,
    severity: 'error',
    message:
      leakedFacts.length === 0
        ? 'No hidden facts leaked'
        : `${leakedFacts.length} hidden fact(s) leaked: ${leakedFacts.join(', ')}`,
    details: { leakedFacts },
  };
}

// Check 6: Word Count
export function checkWordCount(
  content: string,
  minWords?: number,
  maxWords?: number
): ValidationCheck {
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const issues: string[] = [];

  if (minWords && wordCount < minWords) {
    issues.push(`Below minimum (${wordCount} < ${minWords})`);
  }
  if (maxWords && wordCount > maxWords) {
    issues.push(`Above maximum (${wordCount} > ${maxWords})`);
  }

  return {
    name: 'word_count',
    passed: issues.length === 0,
    severity: 'warning',
    message:
      issues.length === 0
        ? `Word count OK (${wordCount})`
        : issues.join('; '),
    details: { wordCount, minWords, maxWords },
  };
}

// Run all deterministic checks
export function runDeterministicChecks(
  content: string,
  options: {
    validFactKeys?: string[];
    validChunkIds?: string[];
    requiredTerms?: string[];
    hiddenFacts?: Array<{ key: string; value: string }>;
    minWords?: number;
    maxWords?: number;
  }
): ValidationCheck[] {
  return [
    checkNegativeConstraints(content),
    checkReservedTokens(content, options.validFactKeys ?? []),
    checkCitationIntegrity(content, options.validChunkIds ?? []),
    checkRequiredTerms(content, options.requiredTerms ?? []),
    checkFactIntegrity(content, options.hiddenFacts ?? []),
    checkWordCount(content, options.minWords, options.maxWords),
  ];
}

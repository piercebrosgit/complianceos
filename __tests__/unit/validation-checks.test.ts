import { describe, it, expect } from 'vitest';
import {
  checkNegativeConstraints,
  checkReservedTokens,
  checkCitationIntegrity,
  checkRequiredTerms,
  checkFactIntegrity,
  checkWordCount,
  runDeterministicChecks,
} from '@/lib/validation/checks';

describe('checkNegativeConstraints', () => {
  it('passes on clean content', () => {
    const result = checkNegativeConstraints(
      'The market grew by 15% in Q4 2025, driven by strong consumer demand.'
    );
    expect(result.passed).toBe(true);
    expect(result.severity).toBe('error');
    expect(result.name).toBe('negative_constraints');
  });

  it('fails on AI refusal patterns', () => {
    const result = checkNegativeConstraints(
      'I cannot provide specific financial advice on this matter.'
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('1 issue');
  });

  it('fails on "As an AI" pattern', () => {
    const result = checkNegativeConstraints(
      'As an AI language model, I should note that these projections are estimates.'
    );
    expect(result.passed).toBe(false);
  });

  it('fails on placeholder text', () => {
    const result = checkNegativeConstraints(
      'The company was founded in [insert year here] by the CEO.'
    );
    expect(result.passed).toBe(false);
  });

  it('fails on TODO markers', () => {
    const result = checkNegativeConstraints(
      'Revenue increased significantly. [TODO] Add specific numbers.'
    );
    expect(result.passed).toBe(false);
  });

  it('fails on lorem ipsum', () => {
    const result = checkNegativeConstraints(
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'
    );
    expect(result.passed).toBe(false);
  });

  it('fails on "your X here" patterns', () => {
    const result = checkNegativeConstraints(
      'Enter [your company name here] in the field below.'
    );
    expect(result.passed).toBe(false);
  });

  it('detects multiple issues', () => {
    const result = checkNegativeConstraints(
      'I cannot help with that. [TODO] Also lorem ipsum here.'
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('3 issue');
  });
});

describe('checkReservedTokens', () => {
  it('passes when no fact tokens exist', () => {
    const result = checkReservedTokens('No tokens here.', ['company_name']);
    expect(result.passed).toBe(true);
    expect(result.name).toBe('reserved_tokens');
  });

  it('passes when all tokens resolve', () => {
    const result = checkReservedTokens(
      'The company {{FACT:company_name}} was founded in {{FACT:founding_year}}.',
      ['company_name', 'founding_year']
    );
    expect(result.passed).toBe(true);
  });

  it('fails when tokens are unresolved', () => {
    const result = checkReservedTokens(
      'The company {{FACT:company_name}} has {{FACT:unknown_metric}} employees.',
      ['company_name']
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('unknown_metric');
  });

  it('passes with empty valid keys and no tokens', () => {
    const result = checkReservedTokens('Plain text.', []);
    expect(result.passed).toBe(true);
  });

  it('severity is warning', () => {
    const result = checkReservedTokens('text', []);
    expect(result.severity).toBe('warning');
  });
});

describe('checkCitationIntegrity', () => {
  it('passes when no citations exist', () => {
    const result = checkCitationIntegrity('No citations.', []);
    expect(result.passed).toBe(true);
    expect(result.name).toBe('citation_integrity');
  });

  it('passes when citations are valid', () => {
    const validId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    const result = checkCitationIntegrity(
      `According to the source [${validId}:1], the data shows growth.`,
      [validId]
    );
    expect(result.passed).toBe(true);
  });

  it('fails on invalid citation IDs', () => {
    const result = checkCitationIntegrity(
      'The study [a1b2c3d4-e5f6-7890-abcd-ef1234567890:1] shows results.',
      ['different-id']
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('1 invalid');
  });

  it('severity is warning', () => {
    const result = checkCitationIntegrity('text', []);
    expect(result.severity).toBe('warning');
  });
});

describe('checkRequiredTerms', () => {
  it('passes when all terms present', () => {
    const result = checkRequiredTerms(
      'The market size grew and the growth rate exceeded expectations with new trends.',
      ['market size', 'growth rate', 'trends']
    );
    expect(result.passed).toBe(true);
    expect(result.name).toBe('required_terms');
  });

  it('is case insensitive', () => {
    const result = checkRequiredTerms(
      'The MARKET SIZE is significant and the Growth Rate is stable.',
      ['market size', 'growth rate']
    );
    expect(result.passed).toBe(true);
  });

  it('fails when terms are missing', () => {
    const result = checkRequiredTerms(
      'The market is growing.',
      ['market size', 'growth rate', 'trends']
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('market size');
    expect(result.message).toContain('growth rate');
    expect(result.message).toContain('trends');
  });

  it('passes with empty required terms', () => {
    const result = checkRequiredTerms('Any content.', []);
    expect(result.passed).toBe(true);
  });

  it('severity is warning', () => {
    const result = checkRequiredTerms('text', []);
    expect(result.severity).toBe('warning');
  });
});

describe('checkFactIntegrity', () => {
  it('passes when no hidden facts exist', () => {
    const result = checkFactIntegrity('Content here.', []);
    expect(result.passed).toBe(true);
    expect(result.name).toBe('fact_integrity');
  });

  it('passes when hidden facts are not leaked', () => {
    const result = checkFactIntegrity(
      'The company performed well last quarter.',
      [{ key: 'revenue', value: '$42,000,000' }]
    );
    expect(result.passed).toBe(true);
  });

  it('fails when hidden facts are leaked', () => {
    const result = checkFactIntegrity(
      'The company earned $42,000,000 in revenue last quarter.',
      [{ key: 'revenue', value: '$42,000,000' }]
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('revenue');
  });

  it('detects multiple leaked facts', () => {
    const result = checkFactIntegrity(
      'Revenue was $42M and the secret password is hunter2.',
      [
        { key: 'revenue', value: '$42M' },
        { key: 'password', value: 'hunter2' },
      ]
    );
    expect(result.passed).toBe(false);
    expect(result.message).toContain('2 hidden fact');
  });

  it('severity is error', () => {
    const result = checkFactIntegrity('text', []);
    expect(result.severity).toBe('error');
  });
});

describe('checkWordCount', () => {
  it('passes within bounds', () => {
    const content = Array(100).fill('word').join(' ');
    const result = checkWordCount(content, 50, 200);
    expect(result.passed).toBe(true);
    expect(result.name).toBe('word_count');
  });

  it('fails below minimum', () => {
    const content = 'Just a few words.';
    const result = checkWordCount(content, 50);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Below minimum');
  });

  it('fails above maximum', () => {
    const content = Array(500).fill('word').join(' ');
    const result = checkWordCount(content, undefined, 100);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Above maximum');
  });

  it('passes with no bounds', () => {
    const result = checkWordCount('Some content.');
    expect(result.passed).toBe(true);
  });

  it('severity is warning', () => {
    const result = checkWordCount('text');
    expect(result.severity).toBe('warning');
  });
});

describe('runDeterministicChecks', () => {
  it('runs all 6 checks', () => {
    const results = runDeterministicChecks('Clean content without issues.', {});
    expect(results).toHaveLength(6);
    expect(results.map((r) => r.name)).toEqual([
      'negative_constraints',
      'reserved_tokens',
      'citation_integrity',
      'required_terms',
      'fact_integrity',
      'word_count',
    ]);
  });

  it('all pass on clean content', () => {
    const results = runDeterministicChecks(
      'The market analysis shows strong growth potential in the technology sector.',
      {
        validFactKeys: [],
        validChunkIds: [],
        requiredTerms: ['market analysis', 'growth'],
        hiddenFacts: [],
        minWords: 5,
        maxWords: 100,
      }
    );
    expect(results.every((r) => r.passed)).toBe(true);
  });

  it('catches mixed failures', () => {
    const results = runDeterministicChecks(
      'I cannot provide that. [TODO] Revenue was $42M.',
      {
        validFactKeys: [],
        validChunkIds: [],
        requiredTerms: ['missing_term'],
        hiddenFacts: [{ key: 'revenue', value: '$42M' }],
        minWords: 500,
      }
    );
    const failed = results.filter((r) => !r.passed);
    expect(failed.length).toBeGreaterThanOrEqual(3);
  });
});

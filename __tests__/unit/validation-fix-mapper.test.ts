import { describe, it, expect } from 'vitest';
import { mapCheckToFix } from '@/lib/utils/validation-fix-mapper';

describe('mapCheckToFix', () => {
  it('maps structure "too long" to shorten action', () => {
    const fix = mapCheckToFix('structure', 'Section is very long (3500 words, maximum 3000)');
    expect(fix.action).toBe('shorten');
    expect(fix.instruction).toContain('Shorten');
  });

  it('maps structure "too short" to expand action', () => {
    const fix = mapCheckToFix('structure', 'Section is very short (20 words, minimum 50)');
    expect(fix.action).toBe('expand');
    expect(fix.instruction).toContain('Expand');
  });

  it('maps structure "exceeds" to shorten action', () => {
    const fix = mapCheckToFix('structure', 'Word count exceeds limit');
    expect(fix.action).toBe('shorten');
  });

  it('maps negative_constraints to custom action', () => {
    const fix = mapCheckToFix('negative_constraints', '3 placeholder/stub issue(s) found');
    expect(fix.action).toBe('custom');
    expect(fix.instruction).toContain('placeholder');
  });

  it('maps incomplete_content to expand action', () => {
    const fix = mapCheckToFix('incomplete_content', '2 incomplete content marker(s) found');
    expect(fix.action).toBe('expand');
    expect(fix.instruction).toContain('Complete');
  });

  it('maps tone_consistency with dominantTone detail', () => {
    const fix = mapCheckToFix('tone_consistency', 'Tone inconsistency found', {
      dominantTone: 'formal',
    });
    expect(fix.action).toBe('change_tone');
    expect(fix.instruction).toContain('formal');
  });

  it('maps tone_consistency defaults to professional', () => {
    const fix = mapCheckToFix('tone_consistency', 'Tone inconsistency found');
    expect(fix.action).toBe('change_tone');
    expect(fix.instruction).toContain('professional');
  });

  it('maps duplication to rewrite action', () => {
    const fix = mapCheckToFix('duplication', '2 duplicated passage(s) found');
    expect(fix.action).toBe('rewrite');
    expect(fix.instruction).toContain('unique');
  });

  it('maps continuity to custom action', () => {
    const fix = mapCheckToFix('continuity', '1 continuity issue found');
    expect(fix.action).toBe('custom');
    expect(fix.instruction).toContain('contradictions');
  });

  it('maps required_terms with missing terms', () => {
    const fix = mapCheckToFix('required_terms', 'Missing terms', {
      missing: ['ROI', 'KPI', 'Q4'],
    });
    expect(fix.action).toBe('custom');
    expect(fix.instruction).toContain('ROI');
    expect(fix.instruction).toContain('KPI');
    expect(fix.instruction).toContain('Q4');
  });

  it('maps required_terms without missing details', () => {
    const fix = mapCheckToFix('required_terms', 'Missing terms');
    expect(fix.action).toBe('custom');
    expect(fix.instruction).toContain('required terms');
  });

  it('maps word_count "below" to expand', () => {
    const fix = mapCheckToFix('word_count', 'Below minimum word count');
    expect(fix.action).toBe('expand');
  });

  it('maps word_count above to shorten', () => {
    const fix = mapCheckToFix('word_count', 'Above maximum word count');
    expect(fix.action).toBe('shorten');
  });

  it('handles unknown check name with fallback', () => {
    const fix = mapCheckToFix('unknown_check', 'Something went wrong');
    expect(fix.action).toBe('custom');
    expect(fix.instruction).toContain('Something went wrong');
  });
});

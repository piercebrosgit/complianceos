import { describe, it, expect } from 'vitest';
import { extractDetailItems } from '@/lib/utils/validation-helpers';

describe('extractDetailItems', () => {
  it('returns message when no details', () => {
    const result = extractDetailItems({ message: 'Something went wrong' });
    expect(result).toEqual([{ description: 'Something went wrong' }]);
  });

  it('returns empty array when no message and no details', () => {
    const result = extractDetailItems({ message: '', details: undefined });
    expect(result).toEqual([]);
  });

  it('extracts from found[] array (incomplete content format)', () => {
    const result = extractDetailItems({
      message: 'Found issues',
      details: {
        found: [
          { sectionId: 's1', sectionTitle: 'Intro', match: 'placeholder text' },
          { sectionId: 's2', sectionTitle: 'Body', match: 'lorem ipsum' },
        ],
      },
    });
    expect(result).toHaveLength(2);
    expect(result[0].sectionId).toBe('s1');
    expect(result[0].sectionTitle).toBe('Intro');
    expect(result[0].description).toBe('placeholder text');
  });

  it('extracts label and match from found items', () => {
    const result = extractDetailItems({
      message: 'Found issues',
      details: {
        found: [
          { sectionId: 's1', sectionTitle: 'Intro', label: 'AI refusal', match: 'I cannot help' },
        ],
      },
    });
    expect(result).toHaveLength(1);
    expect(result[0].description).toBe('AI refusal: I cannot help');
  });

  it('extracts from issues[] array (structure format)', () => {
    const result = extractDetailItems({
      message: 'Structure issues',
      details: {
        issues: [
          { sectionId: 's1', sectionTitle: 'Overview', issue: 'Missing heading' },
          { sectionId: 's2', sectionTitle: 'Details', description: 'Too short' },
        ],
      },
    });
    expect(result).toHaveLength(2);
    expect(result[0].sectionId).toBe('s1');
    expect(result[0].sectionTitle).toBe('Overview');
    expect(result[0].description).toBe('Missing heading');
  });

  it('handles issue field in issues items', () => {
    const result = extractDetailItems({
      message: 'Issues found',
      details: {
        issues: [{ sectionId: 's1', issue: 'Paragraph too long' }],
      },
    });
    expect(result[0].description).toBe('Paragraph too long');
  });

  it('extracts from matches[] array (duplication format)', () => {
    const result = extractDetailItems({
      message: 'Duplicates detected',
      details: {
        matches: [
          {
            sectionAId: 'a1',
            sectionA: 'Introduction',
            sectionBId: 'b1',
            sectionB: 'Summary',
            textA: 'The product is designed to improve workflow efficiency across all departments',
            textB: 'The product improves workflow efficiency across all departments',
          },
        ],
      },
    });
    expect(result).toHaveLength(1);
    expect(result[0].sectionId).toBe('a1');
    expect(result[0].sectionTitle).toBe('Introduction');
    expect(result[0].relatedSectionId).toBe('b1');
    expect(result[0].relatedSectionTitle).toBe('Summary');
    expect(result[0].description).toContain('The product is designed');
    expect(result[0].description).toContain('...');
  });

  it('includes sectionAId and sectionBId from matches', () => {
    const result = extractDetailItems({
      message: 'Duplicates',
      details: {
        matches: [
          { sectionAId: 'x1', sectionA: 'A', sectionBId: 'x2', sectionB: 'B', textA: 'duplicate content here and more' },
        ],
      },
    });
    expect(result[0].sectionId).toBe('x1');
    expect(result[0].relatedSectionId).toBe('x2');
  });

  it('extracts from repeatedThemes[] array', () => {
    const result = extractDetailItems({
      message: 'Repeated themes',
      details: {
        repeatedThemes: [
          { sectionA: 'Intro', sectionB: 'Conclusion', theme: 'market growth' },
          { sectionA: 'Overview', sectionB: 'Summary', theme: 'product vision' },
        ],
      },
    });
    expect(result).toHaveLength(2);
    expect(result[0].sectionTitle).toBe('Intro');
    expect(result[0].relatedSectionTitle).toBe('Conclusion');
    expect(result[0].description).toBe('market growth');
    expect(result[0].sectionId).toBeUndefined();
  });

  it('falls back to message for unknown detail format', () => {
    const result = extractDetailItems({
      message: 'Unrecognized format',
      details: { someRandomKey: [1, 2, 3] },
    });
    expect(result).toEqual([{ description: 'Unrecognized format' }]);
  });

  it('handles empty found array', () => {
    const result = extractDetailItems({
      message: 'No findings',
      details: { found: [] },
    });
    expect(result).toEqual([]);
  });

  it('handles null details', () => {
    const result = extractDetailItems({ message: 'Fallback message', details: null });
    expect(result).toEqual([{ description: 'Fallback message' }]);
  });
});

import { describe, it, expect } from 'vitest';
import { formulateSearchQueries } from '@/lib/research/web-search';

describe('formulateSearchQueries', () => {
  it('generates main query from title and purpose', () => {
    const queries = formulateSearchQueries(
      'Market Analysis',
      'Analyze current market trends'
    );
    expect(queries).toHaveLength(1);
    expect(queries[0]).toBe('Market Analysis: Analyze current market trends');
  });

  it('generates additional queries for required terms', () => {
    const queries = formulateSearchQueries(
      'Market Analysis',
      'Analyze trends',
      ['market size', 'growth rate', 'competitors']
    );
    expect(queries.length).toBeGreaterThan(1);
    expect(queries[0]).toBe('Market Analysis: Analyze trends');
    // Additional query should include some required terms
    expect(queries[1]).toContain('Market Analysis');
  });

  it('chunks required terms into groups of 3', () => {
    const queries = formulateSearchQueries(
      'Analysis',
      'Overview',
      ['term1', 'term2', 'term3', 'term4', 'term5', 'term6']
    );
    // Main query + up to 2 term chunks
    expect(queries.length).toBeLessThanOrEqual(3);
  });

  it('limits to 2 additional queries', () => {
    const manyTerms = Array.from({ length: 20 }, (_, i) => `term${i}`);
    const queries = formulateSearchQueries('Title', 'Purpose', manyTerms);
    expect(queries.length).toBeLessThanOrEqual(3);
  });

  it('handles empty required terms', () => {
    const queries = formulateSearchQueries('Title', 'Purpose', []);
    expect(queries).toHaveLength(1);
  });
});

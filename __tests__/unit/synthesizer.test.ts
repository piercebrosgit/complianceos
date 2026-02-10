import { describe, it, expect } from 'vitest';
import { synthesizeResearch, formatResearchForPrompt } from '@/lib/research/synthesizer';
import type { ResearchResult } from '@/types/generation';

const mockResults: ResearchResult[] = [
  {
    url: 'https://example.gov/report',
    title: 'Government Report 2025',
    content: 'According to the study, 85 percent of businesses adopted cloud computing in 2024. The research found that spending reached 500 billion dollars. Short sentence.',
    score: 0.95,
    domain: 'example.gov',
    reliability: 0.95,
  },
  {
    url: 'https://tech.edu/paper',
    title: 'Academic Paper on AI',
    content: 'A 2024 study found that AI adoption increased by 40 percent year over year. The data shows significant growth in enterprise usage. Simple note.',
    score: 0.9,
    domain: 'tech.edu',
    reliability: 0.88,
  },
  {
    url: 'https://news.com/article',
    title: 'News Article',
    content: 'The report indicates that 3 million new jobs were created in the tech sector. According to industry experts, this trend will continue through 2026.',
    score: 0.7,
    domain: 'news.com',
    reliability: 0.65,
  },
];

describe('synthesizeResearch', () => {
  it('returns empty result for no research', () => {
    const result = synthesizeResearch([], 'Test Section');
    expect(result.summary).toBe('');
    expect(result.keyFacts).toHaveLength(0);
    expect(result.citations).toHaveLength(0);
  });

  it('synthesizes research results into summary', () => {
    const result = synthesizeResearch(mockResults, 'Market Analysis');
    expect(result.summary).toContain('Research for "Market Analysis"');
    expect(result.summary).toContain('Government Report 2025');
    expect(result.summary).toContain('example.gov');
  });

  it('extracts key facts containing numbers/data', () => {
    const result = synthesizeResearch(mockResults, 'Analysis');
    expect(result.keyFacts.length).toBeGreaterThan(0);
    // Key facts should contain data-rich sentences
    const hasNumbers = result.keyFacts.some((f) => /\d/.test(f));
    expect(hasNumbers).toBe(true);
  });

  it('builds citations from top results', () => {
    const result = synthesizeResearch(mockResults, 'Analysis');
    expect(result.citations).toHaveLength(3);
    expect(result.citations[0].source).toBe('Government Report 2025');
    expect(result.citations[0].url).toBe('https://example.gov/report');
    expect(result.citations[0].reliability).toBe(0.95);
  });

  it('limits to top 5 results', () => {
    const manyResults: ResearchResult[] = Array.from({ length: 10 }, (_, i) => ({
      url: `https://example.com/${i}`,
      title: `Result ${i}`,
      content: `Content for result ${i} with some data: ${i * 100} million dollars reported.`,
      score: 0.8,
      domain: 'example.com',
      reliability: 0.7,
    }));

    const result = synthesizeResearch(manyResults, 'Test');
    expect(result.citations).toHaveLength(5);
  });

  it('handles single result', () => {
    const result = synthesizeResearch([mockResults[0]], 'Single');
    expect(result.citations).toHaveLength(1);
    expect(result.summary).toContain('Government Report 2025');
  });
});

describe('formatResearchForPrompt', () => {
  it('returns message for no results', () => {
    const result = formatResearchForPrompt([]);
    expect(result).toBe('No research results available.');
  });

  it('formats results with numbered sources', () => {
    const result = formatResearchForPrompt(mockResults);
    expect(result).toContain('[Source 1] Government Report 2025');
    expect(result).toContain('[Source 2] Academic Paper on AI');
    expect(result).toContain('[Source 3] News Article');
  });

  it('includes domain and reliability', () => {
    const result = formatResearchForPrompt(mockResults);
    expect(result).toContain('Domain: example.gov');
    expect(result).toContain('Reliability: 95%');
    expect(result).toContain('Domain: tech.edu');
    expect(result).toContain('Reliability: 88%');
  });

  it('includes URLs', () => {
    const result = formatResearchForPrompt(mockResults);
    expect(result).toContain('URL: https://example.gov/report');
    expect(result).toContain('URL: https://tech.edu/paper');
  });

  it('separates results with dividers', () => {
    const result = formatResearchForPrompt(mockResults);
    expect(result).toContain('---');
  });
});

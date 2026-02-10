import { describe, it, expect } from 'vitest';
import { estimateTokens, estimateContextPackTokens } from '@/lib/ai/token-counter';
import type { ContextPack } from '@/types/generation';

describe('estimateTokens', () => {
  it('estimates tokens for a short string', () => {
    const tokens = estimateTokens('Hello world');
    expect(tokens).toBeGreaterThan(0);
    expect(tokens).toBeLessThan(10);
  });

  it('estimates tokens for a longer string', () => {
    const longText = 'word '.repeat(1000);
    const tokens = estimateTokens(longText);
    // Rough estimate: 1 token per ~4 chars, so 5000 chars ~ 1250 tokens
    expect(tokens).toBeGreaterThan(200);
    expect(tokens).toBeLessThan(2000);
  });

  it('returns 0 for empty string', () => {
    const tokens = estimateTokens('');
    expect(tokens).toBe(0);
  });
});

describe('estimateContextPackTokens', () => {
  const minimalPack: ContextPack = {
    global: {
      facts: [],
      glossary: {},
      globalPrompt: '',
    },
    chapter: {
      intentCard: {
        chapterId: 'ch1',
        title: 'Chapter 1',
        purpose: 'Introduction',
        themes: [],
        keyPoints: [],
      },
    },
    local: {
      sectionTitle: 'Test Section',
      contract: { purpose: 'Test purpose' },
      skeleton: null,
      previousSections: [],
    },
    research: {
      queries: [],
      results: [],
    },
    dso: {
      glossary: {},
      entities: {},
      crossRefs: [],
      styleFingerprint: { tone: 'neutral', formality: 0.5, technicalLevel: 0.5, voice: 'active' },
    },
  };

  it('estimates tokens for minimal context pack', () => {
    const tokens = estimateContextPackTokens(minimalPack);
    expect(tokens).toBeGreaterThan(0);
  });

  it('increases with more facts', () => {
    const withFacts: ContextPack = {
      ...minimalPack,
      global: {
        ...minimalPack.global,
        facts: Array.from({ length: 20 }, (_, i) => ({
          key: `fact_${i}`,
          value: `Value ${i}`,
          data_type: 'text',
        })),
      },
    };
    const base = estimateContextPackTokens(minimalPack);
    const withMore = estimateContextPackTokens(withFacts);
    expect(withMore).toBeGreaterThan(base);
  });

  it('increases with glossary entries', () => {
    const withGlossary: ContextPack = {
      ...minimalPack,
      global: {
        ...minimalPack.global,
        glossary: {
          API: 'Application Programming Interface',
          REST: 'Representational State Transfer',
          SDK: 'Software Development Kit',
        },
      },
    };
    const base = estimateContextPackTokens(minimalPack);
    const withMore = estimateContextPackTokens(withGlossary);
    expect(withMore).toBeGreaterThan(base);
  });

  it('increases with research results', () => {
    const withResearch: ContextPack = {
      ...minimalPack,
      research: {
        queries: ['test query'],
        results: Array.from({ length: 5 }, (_, i) => ({
          url: `https://example.com/${i}`,
          title: `Result ${i}`,
          content: 'Some research content that is fairly long and detailed.',
          score: 0.8,
          domain: 'example.com',
          reliability: 0.7,
        })),
      },
    };
    const base = estimateContextPackTokens(minimalPack);
    const withMore = estimateContextPackTokens(withResearch);
    expect(withMore).toBeGreaterThan(base);
  });

  it('increases with previous sections', () => {
    const withPrevious: ContextPack = {
      ...minimalPack,
      local: {
        ...minimalPack.local,
        previousSections: [
          { title: 'Previous Section', content: 'Some previous content that provides context.' },
          { title: 'Another Section', content: 'More previous content for reference.' },
        ],
      },
    };
    const base = estimateContextPackTokens(minimalPack);
    const withMore = estimateContextPackTokens(withPrevious);
    expect(withMore).toBeGreaterThan(base);
  });
});

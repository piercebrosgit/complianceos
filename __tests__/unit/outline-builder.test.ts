import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/constants/default-templates', () => ({
  DEFAULT_TEMPLATES: [
    {
      id: 'template-1',
      name: 'PRD Template',
      doc_type: 'prd',
      sections: [
        {
          title: 'Overview',
          depth: 0,
          order: 0,
          contract: { purpose: 'Overview of product', min_words: 200, max_words: 500 },
        },
        {
          title: 'Requirements',
          depth: 0,
          order: 1,
          contract: { purpose: 'Detailed requirements', min_words: 500, max_words: 1500 },
        },
      ],
    },
  ],
}));

vi.mock('@/lib/constants/question-banks', () => ({
  QUESTION_BANKS: {
    prd: [
      { id: 'product_name', mapping: ['Overview'] },
      { id: 'requirements', mapping: ['Requirements'] },
    ],
  },
}));

import { buildOutlineFromTemplate } from '@/lib/generation/outline-builder';

describe('buildOutlineFromTemplate', () => {
  describe('template resolution', () => {
    it('returns default sections when no template matches', () => {
      const result = buildOutlineFromTemplate('unknown_type', null, {}, '');
      expect(result.sections).toHaveLength(3);
      expect(result.sections[0].title).toBe('Introduction');
      expect(result.sections[1].title).toBe('Main Content');
      expect(result.sections[2].title).toBe('Conclusion');
    });

    it('uses matching template when templateId provided', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', {}, '');
      expect(result.sections).toHaveLength(2);
      expect(result.sections[0].title).toBe('Overview');
      expect(result.sections[1].title).toBe('Requirements');
    });

    it('falls back to docType template when templateId not found', () => {
      const result = buildOutlineFromTemplate('prd', 'nonexistent-id', {}, '');
      expect(result.sections).toHaveLength(2);
      expect(result.sections[0].title).toBe('Overview');
      expect(result.sections[1].title).toBe('Requirements');
    });
  });

  describe('extractFacts (tested indirectly)', () => {
    it('detects number data type for "42"', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { count: '42' }, '');
      const numberFact = result.facts.find((f) => f.key === 'count');
      expect(numberFact).toBeDefined();
      expect(numberFact!.data_type).toBe('number');
      expect(numberFact!.value).toBe('42');
    });

    it('detects date data type for "2025-01-15"', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { deadline: '2025-01-15' }, '');
      const dateFact = result.facts.find((f) => f.key === 'deadline');
      expect(dateFact).toBeDefined();
      expect(dateFact!.data_type).toBe('date');
      expect(dateFact!.value).toBe('2025-01-15');
    });

    it('defaults to text data type', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { description: 'A great product' }, '');
      const textFact = result.facts.find((f) => f.key === 'description');
      expect(textFact).toBeDefined();
      expect(textFact!.data_type).toBe('text');
    });

    it('skips empty answers', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { empty: '', filled: 'value' }, '');
      expect(result.facts.find((f) => f.key === 'empty')).toBeUndefined();
      expect(result.facts.find((f) => f.key === 'filled')).toBeDefined();
    });

    it('joins array answers with comma', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { tags: ['web', 'mobile', 'api'] }, '');
      const arrayFact = result.facts.find((f) => f.key === 'tags');
      expect(arrayFact).toBeDefined();
      expect(arrayFact!.value).toBe('web, mobile, api');
      expect(arrayFact!.data_type).toBe('text');
    });
  });

  describe('getLengthScaleFactor (tested indirectly)', () => {
    it('returns 0.6 for "short"', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { length: 'short' }, '');
      // Overview: min_words 200 * 0.6 = 120, max_words 500 * 0.6 = 300
      expect(result.sections[0].contract.min_words).toBe(120);
      expect(result.sections[0].contract.max_words).toBe(300);
    });

    it('returns 1.4 for "long"', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { length: 'long' }, '');
      // Overview: min_words 200 * 1.4 = 280, max_words 500 * 1.4 = 700
      expect(result.sections[0].contract.min_words).toBe(280);
      expect(result.sections[0].contract.max_words).toBe(700);
    });

    it('returns 1.8 for "comprehensive"', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { length: 'comprehensive' }, '');
      // Overview: min_words 200 * 1.8 = 360, max_words 500 * 1.8 = 900
      expect(result.sections[0].contract.min_words).toBe(360);
      expect(result.sections[0].contract.max_words).toBe(900);
    });

    it('returns 1.0 for "medium"', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { length: 'medium' }, '');
      // No scaling: min_words stays 200, max_words stays 500
      expect(result.sections[0].contract.min_words).toBe(200);
      expect(result.sections[0].contract.max_words).toBe(500);
    });
  });

  describe('generateTitle (tested indirectly)', () => {
    it('uses title answer when present', () => {
      const result = buildOutlineFromTemplate('prd', 'template-1', { title: 'My Custom Title' }, '');
      expect(result.title).toBe('My Custom Title');
    });

    it('uses org_name with doc type label', () => {
      const result = buildOutlineFromTemplate('policy', null, { org_name: 'Acme Corp' }, '');
      expect(result.title).toBe('Acme Corp Policy');
    });

    it('returns fallback for unknown doc type', () => {
      const result = buildOutlineFromTemplate('mystery_doc', null, {}, '');
      expect(result.title).toBe('Untitled Document');
    });
  });
});

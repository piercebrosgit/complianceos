import { describe, it, expect } from 'vitest';
import { DEFAULT_TEMPLATES } from '@/lib/constants/default-templates';

describe('DEFAULT_TEMPLATES', () => {
  it('has 5 default templates', () => {
    expect(DEFAULT_TEMPLATES).toHaveLength(5);
  });

  it('each template has required fields', () => {
    for (const template of DEFAULT_TEMPLATES) {
      expect(template.id).toBeTruthy();
      expect(template.name).toBeTruthy();
      expect(template.description).toBeTruthy();
      expect(template.doc_type).toBeTruthy();
      expect(template.sections.length).toBeGreaterThan(0);
    }
  });

  it('each section has a contract with purpose', () => {
    for (const template of DEFAULT_TEMPLATES) {
      for (const section of template.sections) {
        expect(section.title).toBeTruthy();
        expect(typeof section.depth).toBe('number');
        expect(typeof section.order).toBe('number');
        expect(section.contract).toBeDefined();
        expect(section.contract.purpose).toBeTruthy();
      }
    }
  });

  it('section orders are sequential', () => {
    for (const template of DEFAULT_TEMPLATES) {
      const orders = template.sections.map((s) => s.order);
      for (let i = 0; i < orders.length; i++) {
        expect(orders[i]).toBe(i);
      }
    }
  });

  it('business report template has correct structure', () => {
    const bizReport = DEFAULT_TEMPLATES.find((t) => t.doc_type === 'business_report');
    expect(bizReport).toBeDefined();
    expect(bizReport!.name).toBe('Standard Business Report');
    expect(bizReport!.sections.length).toBeGreaterThanOrEqual(10);
    // Should start with Executive Summary
    expect(bizReport!.sections[0].title).toBe('Executive Summary');
  });

  it('PRD template has correct structure', () => {
    const prd = DEFAULT_TEMPLATES.find((t) => t.doc_type === 'prd');
    expect(prd).toBeDefined();
    expect(prd!.sections[0].title).toBe('Overview');
    // Should have functional requirements
    const funcReq = prd!.sections.find((s) => s.title === 'Functional Requirements');
    expect(funcReq).toBeDefined();
  });

  it('book template has chapter structure', () => {
    const book = DEFAULT_TEMPLATES.find((t) => t.doc_type === 'book');
    expect(book).toBeDefined();
    const chapters = book!.sections.filter((s) => s.title.startsWith('Chapter'));
    expect(chapters.length).toBeGreaterThanOrEqual(5);
    // Chapters should have larger word limits
    for (const ch of chapters) {
      expect(ch.contract.min_words).toBeGreaterThanOrEqual(1500);
    }
  });

  it('legal template has signature section', () => {
    const legal = DEFAULT_TEMPLATES.find((t) => t.doc_type === 'legal');
    expect(legal).toBeDefined();
    const lastSection = legal!.sections[legal!.sections.length - 1];
    expect(lastSection.title).toBe('Signatures');
  });

  it('research template starts with abstract', () => {
    const research = DEFAULT_TEMPLATES.find((t) => t.doc_type === 'research');
    expect(research).toBeDefined();
    expect(research!.sections[0].title).toBe('Abstract');
    // Abstract should have tight word limits
    expect(research!.sections[0].contract.max_words).toBeLessThanOrEqual(400);
  });

  it('word limits are valid', () => {
    for (const template of DEFAULT_TEMPLATES) {
      for (const section of template.sections) {
        if (section.contract.min_words && section.contract.max_words) {
          expect(section.contract.max_words).toBeGreaterThan(section.contract.min_words);
        }
      }
    }
  });
});

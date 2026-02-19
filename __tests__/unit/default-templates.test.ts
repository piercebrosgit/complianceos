import { describe, it, expect } from 'vitest';
import { DEFAULT_TEMPLATES } from '@/lib/constants/default-templates';

describe('DEFAULT_TEMPLATES', () => {
  it('has at least 60 templates across 9 categories', () => {
    expect(DEFAULT_TEMPLATES.length).toBeGreaterThanOrEqual(60);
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

  it('covers all 9 GRC doc types', () => {
    const docTypes = new Set(DEFAULT_TEMPLATES.map((t) => t.doc_type));
    expect(docTypes).toContain('policy');
    expect(docTypes).toContain('compliance');
    expect(docTypes).toContain('risk');
    expect(docTypes).toContain('contract');
    expect(docTypes).toContain('vendor');
    expect(docTypes).toContain('report');
    expect(docTypes).toContain('questionnaire');
    expect(docTypes).toContain('process');
    expect(docTypes).toContain('general');
  });

  it('policy templates start with Information Security Policy', () => {
    const infosec = DEFAULT_TEMPLATES.find((t) => t.id === 'policy-infosec');
    expect(infosec).toBeDefined();
    expect(infosec!.sections[0].title).toBe('Purpose & Scope');
  });

  it('contract templates include MSA with signatures', () => {
    const msa = DEFAULT_TEMPLATES.find((t) => t.id === 'contract-msa');
    expect(msa).toBeDefined();
    const lastSection = msa!.sections[msa!.sections.length - 1];
    expect(lastSection.title).toBe('Signatures');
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

  it('all template IDs are unique', () => {
    const ids = DEFAULT_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

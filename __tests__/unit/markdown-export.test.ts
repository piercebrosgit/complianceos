import { describe, it, expect } from 'vitest';
import { resolveTokens, exportToMarkdown } from '@/lib/export/markdown';

describe('resolveTokens', () => {
  it('replaces single fact token', () => {
    const result = resolveTokens(
      'The company is {{FACT:company_name}}.',
      { company_name: 'Acme Corp' }
    );
    expect(result).toBe('The company is Acme Corp.');
  });

  it('replaces multiple fact tokens', () => {
    const result = resolveTokens(
      '{{FACT:company_name}} was founded in {{FACT:year}}.',
      { company_name: 'Acme Corp', year: '2020' }
    );
    expect(result).toBe('Acme Corp was founded in 2020.');
  });

  it('preserves unresolvable tokens', () => {
    const result = resolveTokens(
      'Contact {{FACT:unknown_key}} for details.',
      { company_name: 'Acme Corp' }
    );
    expect(result).toBe('Contact {{FACT:unknown_key}} for details.');
  });

  it('returns unchanged content when no tokens present', () => {
    const result = resolveTokens('No tokens here.', { key: 'value' });
    expect(result).toBe('No tokens here.');
  });

  it('handles empty facts', () => {
    const result = resolveTokens('{{FACT:key}} test', {});
    expect(result).toBe('{{FACT:key}} test');
  });

  it('handles empty content', () => {
    const result = resolveTokens('', { key: 'value' });
    expect(result).toBe('');
  });
});

describe('exportToMarkdown', () => {
  it('exports a simple document', () => {
    const result = exportToMarkdown(
      [
        { title: 'Introduction', depth: 0, content: 'This is the intro.' },
        { title: 'Details', depth: 1, content: 'Here are the details.' },
      ],
      { title: 'My Document' }
    );

    expect(result).toContain('# My Document');
    expect(result).toContain('## Introduction');
    expect(result).toContain('### Details');
    expect(result).toContain('This is the intro.');
    expect(result).toContain('Here are the details.');
  });

  it('resolves tokens when facts provided', () => {
    const result = exportToMarkdown(
      [{ title: 'Section', depth: 0, content: 'Company: {{FACT:name}}.' }],
      { title: 'Doc', facts: { name: 'Acme' } }
    );

    expect(result).toContain('Company: Acme.');
    expect(result).not.toContain('{{FACT:name}}');
  });

  it('does not resolve tokens when facts not provided', () => {
    const result = exportToMarkdown(
      [{ title: 'Section', depth: 0, content: 'Company: {{FACT:name}}.' }],
      { title: 'Doc' }
    );

    expect(result).toContain('{{FACT:name}}');
  });

  it('caps heading depth at h6', () => {
    const result = exportToMarkdown(
      [{ title: 'Deep Section', depth: 4, content: 'Content.' }],
      { title: 'Doc' }
    );

    // depth 4 + 2 = 6, capped at 6
    expect(result).toContain('###### Deep Section');
  });

  it('handles empty sections', () => {
    const result = exportToMarkdown([], { title: 'Empty Doc' });
    expect(result).toContain('# Empty Doc');
    // Should only have the title
    expect(result.trim()).toBe('# Empty Doc');
  });

  it('exports multiple sections with correct heading hierarchy', () => {
    const result = exportToMarkdown(
      [
        { title: 'Chapter 1', depth: 0, content: 'Chapter content.' },
        { title: 'Section 1.1', depth: 1, content: 'Section content.' },
        { title: 'Subsection 1.1.1', depth: 2, content: 'Sub content.' },
        { title: 'Chapter 2', depth: 0, content: 'Chapter 2 content.' },
      ],
      { title: 'Full Document' }
    );

    const lines = result.split('\n');
    const headings = lines.filter((l) => l.startsWith('#'));
    expect(headings).toHaveLength(5); // title + 4 sections
    expect(headings[0]).toBe('# Full Document');
    expect(headings[1]).toBe('## Chapter 1');
    expect(headings[2]).toBe('### Section 1.1');
    expect(headings[3]).toBe('#### Subsection 1.1.1');
    expect(headings[4]).toBe('## Chapter 2');
  });
});

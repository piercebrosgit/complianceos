import { describe, it, expect } from 'vitest';
import { markdownToHtml } from '@/lib/utils/markdown-to-html';

describe('markdownToHtml', () => {
  it('converts markdown heading to HTML', async () => {
    const result = await markdownToHtml('# Hello World');
    expect(result).toContain('<h1>');
    expect(result).toContain('Hello World');
    expect(result).toContain('</h1>');
  });

  it('converts markdown paragraph to HTML', async () => {
    const result = await markdownToHtml('This is a paragraph.');
    expect(result).toContain('<p>');
    expect(result).toContain('This is a paragraph.');
    expect(result).toContain('</p>');
  });

  it('converts bold and italic', async () => {
    const result = await markdownToHtml('This is **bold** and *italic* text.');
    expect(result).toContain('<strong>bold</strong>');
    expect(result).toContain('<em>italic</em>');
  });

  it('returns empty string for empty input', async () => {
    const result = await markdownToHtml('');
    expect(result).toBe('');
  });

  it('returns empty string for whitespace-only input', async () => {
    const result = await markdownToHtml('   ');
    expect(result).toBe('');
  });

  it('returns input as-is when starts with HTML tag', async () => {
    const html = '<div>Already HTML</div>';
    const result = await markdownToHtml(html);
    expect(result).toBe(html);
  });

  it('handles complex markdown (lists, links)', async () => {
    const md = `- Item 1\n- Item 2\n- [Link](https://example.com)`;
    const result = await markdownToHtml(md);
    expect(result).toContain('<ul>');
    expect(result).toContain('<li>');
    expect(result).toContain('Item 1');
    expect(result).toContain('<a');
    expect(result).toContain('https://example.com');
  });

  it('converts code blocks', async () => {
    const md = '```\nconst x = 1;\n```';
    const result = await markdownToHtml(md);
    expect(result).toContain('<code>');
    expect(result).toContain('const x = 1;');
  });
});

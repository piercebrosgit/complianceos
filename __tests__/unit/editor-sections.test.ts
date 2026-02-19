// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the editor store before importing the module under test
vi.mock('@/lib/stores/editor-store', () => {
  const setHighlightTarget = vi.fn();
  return {
    useEditorStore: {
      getState: () => ({ setHighlightTarget }),
      __mockSetHighlightTarget: setHighlightTarget,
    },
  };
});

// scrollIntoView is not implemented in happy-dom
Element.prototype.scrollIntoView = vi.fn();

import {
  scrollToSection,
  scrollToIssue,
  extractSectionContent,
} from '@/lib/utils/editor-sections';

/**
 * Helper: build a DOM container with headings and body content.
 *
 *   <div>
 *     <h2 data-section-id="sec-1">Introduction</h2>
 *     <p>First paragraph content</p>
 *     <p>Second paragraph content</p>
 *     <h2 data-section-id="sec-2">Details</h2>
 *     <p>Details body</p>
 *   </div>
 */
function buildBasicDOM() {
  const container = document.createElement('div');

  const h2a = document.createElement('h2');
  h2a.setAttribute('data-section-id', 'sec-1');
  h2a.textContent = 'Introduction';
  container.appendChild(h2a);

  const p1 = document.createElement('p');
  p1.textContent = 'First paragraph content';
  container.appendChild(p1);

  const p2 = document.createElement('p');
  p2.textContent = 'Second paragraph content';
  container.appendChild(p2);

  const h2b = document.createElement('h2');
  h2b.setAttribute('data-section-id', 'sec-2');
  h2b.textContent = 'Details';
  container.appendChild(h2b);

  const p3 = document.createElement('p');
  p3.textContent = 'Details body';
  container.appendChild(p3);

  document.body.appendChild(container);
}

/**
 * Helper: build a DOM with nested heading levels.
 *
 *   <h1 data-section-id="s-1">Top</h1>
 *   <p>Top body</p>
 *   <h2 data-section-id="s-1-1">Sub</h2>
 *   <p>Sub body</p>
 *   <h1 data-section-id="s-2">Next Top</h1>
 *   <p>Next body</p>
 */
function buildNestedDOM() {
  const container = document.createElement('div');

  const h1a = document.createElement('h1');
  h1a.setAttribute('data-section-id', 's-1');
  h1a.textContent = 'Top';
  container.appendChild(h1a);

  const p1 = document.createElement('p');
  p1.textContent = 'Top body';
  container.appendChild(p1);

  const h2 = document.createElement('h2');
  h2.setAttribute('data-section-id', 's-1-1');
  h2.textContent = 'Sub';
  container.appendChild(h2);

  const p2 = document.createElement('p');
  p2.textContent = 'Sub body';
  container.appendChild(p2);

  const h1b = document.createElement('h1');
  h1b.setAttribute('data-section-id', 's-2');
  h1b.textContent = 'Next Top';
  container.appendChild(h1b);

  const p3 = document.createElement('p');
  p3.textContent = 'Next body';
  container.appendChild(p3);

  document.body.appendChild(container);
}

describe('editor-sections', () => {
  let setHighlightTarget: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    document.body.innerHTML = '';
    document.head.innerHTML = '';
    // Reset the module-level styleInjected flag by re-importing fresh module
    vi.resetModules();

    // Re-obtain the mock reference after resetModules
    const storeMod = await import('@/lib/stores/editor-store');
    const store = (storeMod as any).useEditorStore;
    setHighlightTarget = store.__mockSetHighlightTarget;
    setHighlightTarget.mockClear();

    (Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>).mockClear();
  });

  // ─── extractSectionContent ──────────────────────────────────

  describe('extractSectionContent', () => {
    it('returns empty array when no headings are present', async () => {
      const { extractSectionContent: extract } = await import(
        '@/lib/utils/editor-sections'
      );
      const result = extract();
      expect(result).toEqual([]);
    });

    it('extracts sections from headings with data-section-id', async () => {
      buildBasicDOM();
      const { extractSectionContent: extract } = await import(
        '@/lib/utils/editor-sections'
      );

      const result = extract();
      expect(result).toHaveLength(2);
      expect(result[0].sectionId).toBe('sec-1');
      expect(result[1].sectionId).toBe('sec-2');
    });

    it('collects sibling content until next same-level heading', async () => {
      buildBasicDOM();
      const { extractSectionContent: extract } = await import(
        '@/lib/utils/editor-sections'
      );

      const result = extract();
      // sec-1 has two <p> siblings before sec-2's <h2>
      expect(result[0].text).toContain('First paragraph content');
      expect(result[0].text).toContain('Second paragraph content');
      // sec-2 has one <p> sibling
      expect(result[1].text).toBe('Details body');
    });

    it('handles nested headings (H2 inside H1 section)', async () => {
      buildNestedDOM();
      const { extractSectionContent: extract } = await import(
        '@/lib/utils/editor-sections'
      );

      const result = extract();
      // Three headings with data-section-id: s-1, s-1-1, s-2
      expect(result).toHaveLength(3);

      // s-1 (H1) collects siblings until s-2 (next H1), but includes H2 and its content
      expect(result[0].sectionId).toBe('s-1');
      expect(result[0].text).toContain('Top body');
      expect(result[0].text).toContain('Sub body');

      // s-1-1 (H2) collects siblings until s-2 (H1, which is <= H2 level)
      expect(result[1].sectionId).toBe('s-1-1');
      expect(result[1].text).toBe('Sub body');

      // s-2 (H1) collects remaining
      expect(result[2].sectionId).toBe('s-2');
      expect(result[2].text).toBe('Next body');
    });

    it('returns html and text content for each section', async () => {
      buildBasicDOM();
      const { extractSectionContent: extract } = await import(
        '@/lib/utils/editor-sections'
      );

      const result = extract();
      // HTML should contain the raw <p> tags
      expect(result[0].html).toContain('<p>');
      expect(result[0].html).toContain('First paragraph content');
      // Text should be plain content joined by newlines
      expect(result[0].text).toBe(
        'First paragraph content\nSecond paragraph content'
      );
    });
  });

  // ─── scrollToSection ──────────────────────────────────────

  describe('scrollToSection', () => {
    it('calls scrollIntoView on the matching element', async () => {
      buildBasicDOM();
      const { scrollToSection: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      scroll('sec-1');

      const heading = document.querySelector('[data-section-id="sec-1"]');
      expect(heading!.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      });
    });

    it('does nothing when element not found', async () => {
      const { scrollToSection: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      // No DOM set up, so no element will be found
      scroll('nonexistent');

      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
      expect(setHighlightTarget).not.toHaveBeenCalled();
    });

    it('calls setHighlightTarget with sectionId', async () => {
      buildBasicDOM();
      const { scrollToSection: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      scroll('sec-2');

      expect(setHighlightTarget).toHaveBeenCalledWith({ sectionId: 'sec-2' });
    });

    it('injects highlight style into document.head once', async () => {
      buildBasicDOM();
      const { scrollToSection: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      scroll('sec-1');
      scroll('sec-2');

      // Only one <style> tag should be injected regardless of how many calls
      const styleTags = document.head.querySelectorAll('style');
      expect(styleTags).toHaveLength(1);
      expect(styleTags[0].textContent).toContain('section-highlight');
    });
  });

  // ─── scrollToIssue ──────────────────────────────────────

  describe('scrollToIssue', () => {
    it('scrolls to heading when no searchText is provided', async () => {
      buildBasicDOM();
      const { scrollToIssue: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      scroll('sec-1');

      const heading = document.querySelector('[data-section-id="sec-1"]');
      expect(heading!.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      });
      expect(setHighlightTarget).toHaveBeenCalledWith({
        sectionId: 'sec-1',
        searchText: undefined,
      });
    });

    it('scrolls to matching paragraph when searchText is found', async () => {
      buildBasicDOM();
      const { scrollToIssue: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      scroll('sec-1', 'Second paragraph content');

      // The second <p> should be scrolled into view, not the heading
      const paragraphs = document.querySelectorAll('p');
      const secondP = paragraphs[1]; // "Second paragraph content"
      expect(secondP.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      });
      expect(setHighlightTarget).toHaveBeenCalledWith({
        sectionId: 'sec-1',
        searchText: 'Second paragraph content',
      });
    });

    it('falls back to heading when searchText is not found', async () => {
      buildBasicDOM();
      const { scrollToIssue: scroll } = await import(
        '@/lib/utils/editor-sections'
      );

      scroll('sec-1', 'This text does not exist anywhere in the DOM');

      const heading = document.querySelector('[data-section-id="sec-1"]');
      expect(heading!.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      });
      expect(setHighlightTarget).toHaveBeenCalledWith({
        sectionId: 'sec-1',
        searchText: 'This text does not exist anywhere in the DOM',
      });
    });
  });
});

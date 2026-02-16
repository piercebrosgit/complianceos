/**
 * Utilities for interacting with section-wrapped content in the Tiptap editor.
 * Sections are identified by headings with `data-section-id` attributes
 * (added via ProseMirror node decorations in document-editor.tsx).
 * A "section" spans from the heading to (but not including) the next heading
 * of the same or higher level.
 */

import { useEditorStore } from '@/lib/stores/editor-store';

export interface ExtractedSection {
  sectionId: string;
  html: string;
  text: string;
}

// Inject the highlight style once — used by ProseMirror decoration classes
let styleInjected = false;
function ensureHighlightStyle() {
  if (styleInjected) return;
  styleInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .section-highlight {
      background-color: rgba(250, 204, 21, 0.15) !important;
      box-shadow: inset 0 0 0 2px rgba(250, 204, 21, 0.6) !important;
      border-radius: 4px !important;
      transition: background-color 0.2s ease, box-shadow 0.2s ease;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Get all sibling elements that belong to a section (heading + body content).
 */
function getSectionSiblings(heading: HTMLElement): HTMLElement[] {
  const headingNum = parseInt(heading.tagName.charAt(1));
  const siblings: HTMLElement[] = [];
  let next = heading.nextElementSibling;
  while (next) {
    const nextEl = next as HTMLElement;
    if (/^H[1-6]$/i.test(nextEl.tagName)) {
      const nextNum = parseInt(nextEl.tagName.charAt(1));
      if (nextNum <= headingNum) break;
    }
    siblings.push(nextEl);
    next = next.nextElementSibling;
  }
  return siblings;
}

/**
 * Search siblings for an element whose text content contains the needle.
 * Also checks child elements (p, li, td, blockquote) for more precise targeting.
 */
function searchInSiblings(siblings: HTMLElement[], needle: string): HTMLElement | null {
  for (const sib of siblings) {
    if (sib.textContent?.includes(needle)) return sib;
    for (const child of sib.querySelectorAll<HTMLElement>('p, li, td, blockquote')) {
      if (child.textContent?.includes(needle)) return child;
    }
  }
  return null;
}

/**
 * Multi-strategy text matching to find the element containing an issue.
 */
function findMatchingElement(heading: HTMLElement, siblings: HTMLElement[], searchText: string): HTMLElement | null {
  const direct = searchInSiblings(siblings, searchText.slice(0, 80));
  if (direct) return direct;

  const markerMatch = searchText.match(/^(\w+)\s+marker/i);
  if (markerMatch) {
    const found = searchInSiblings(siblings, markerMatch[1]);
    if (found) return found;
  }

  const colonIdx = searchText.indexOf(': ');
  if (colonIdx > 0) {
    const afterColon = searchText.slice(colonIdx + 2);
    const found = searchInSiblings(siblings, afterColon.slice(0, 40));
    if (found) return found;
  }

  const quoted = searchText.match(/['"]([^'"]{10,})['"]/);
  if (quoted) {
    const found = searchInSiblings(siblings, quoted[1].slice(0, 40));
    if (found) return found;
  }

  return null;
}

/**
 * Scroll the editor viewport to a specific section and briefly highlight it.
 */
export function scrollToSection(sectionId: string) {
  const el = document.querySelector<HTMLElement>(
    `[data-section-id="${sectionId}"]`
  );
  if (!el) return;

  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  ensureHighlightStyle();
  useEditorStore.getState().setHighlightTarget({ sectionId });
}

/**
 * Scroll to a specific issue within a section.
 * If searchText is provided, scrolls to the matching paragraph/element.
 * Highlight is applied via ProseMirror decorations and persists until user interaction.
 */
export function scrollToIssue(sectionId: string, searchText?: string) {
  const heading = document.querySelector<HTMLElement>(
    `[data-section-id="${sectionId}"]`
  );
  if (!heading) return;

  let targetEl: HTMLElement = heading;

  if (searchText) {
    const siblings = getSectionSiblings(heading);
    const match = findMatchingElement(heading, siblings, searchText);
    if (match) targetEl = match;
  }

  targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  ensureHighlightStyle();
  useEditorStore.getState().setHighlightTarget({ sectionId, searchText });
}

/**
 * Extract content from all sections in the editor DOM.
 */
export function extractSectionContent(): ExtractedSection[] {
  const headings = document.querySelectorAll<HTMLElement>('[data-section-id]');
  const result: ExtractedSection[] = [];

  headings.forEach((heading) => {
    const sectionId = heading.getAttribute('data-section-id');
    if (!sectionId) return;

    const siblings = getSectionSiblings(heading);
    const html = siblings.map((el) => el.outerHTML).join('');
    const text = siblings.map((el) => el.textContent ?? '').join('\n');

    result.push({ sectionId, html, text });
  });

  return result;
}

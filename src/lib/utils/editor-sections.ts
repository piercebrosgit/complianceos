/**
 * Utilities for interacting with section-wrapped content in the Tiptap editor.
 * Sections are rendered as `<div data-section-id="...">` wrappers.
 */

export interface ExtractedSection {
  sectionId: string;
  html: string;
  text: string;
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

  // Temporary yellow ring highlight for 2 seconds
  el.style.outline = '2px solid #facc15';
  el.style.outlineOffset = '4px';
  el.style.borderRadius = '4px';
  el.style.transition = 'outline-color 0.3s ease';

  setTimeout(() => {
    el.style.outlineColor = 'transparent';
    setTimeout(() => {
      el.style.outline = '';
      el.style.outlineOffset = '';
      el.style.borderRadius = '';
      el.style.transition = '';
    }, 300);
  }, 2000);
}

/**
 * Extract content from all section wrappers in the editor DOM.
 * Returns an array of { sectionId, html, text } for each section div.
 */
export function extractSectionContent(): ExtractedSection[] {
  const elements = document.querySelectorAll<HTMLElement>('[data-section-id]');
  const result: ExtractedSection[] = [];

  elements.forEach((el) => {
    const sectionId = el.getAttribute('data-section-id');
    if (!sectionId) return;

    result.push({
      sectionId,
      html: el.innerHTML,
      text: el.textContent ?? '',
    });
  });

  return result;
}

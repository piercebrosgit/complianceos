/**
 * Utilities for interacting with section-wrapped content in the Tiptap editor.
 * Sections are identified by headings with `data-section-id` attributes
 * (added via ProseMirror node decorations in document-editor.tsx).
 * A "section" spans from the heading to (but not including) the next heading
 * of the same or higher level.
 */

export interface ExtractedSection {
  sectionId: string;
  html: string;
  text: string;
}

// Inject a global style for the highlight animation once
let styleInjected = false;
function ensureHighlightStyle() {
  if (styleInjected) return;
  styleInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    @keyframes section-highlight-in {
      from { outline-color: transparent; }
      to { outline-color: #facc15; }
    }
    @keyframes section-highlight-out {
      from { outline-color: #facc15; }
      to { outline-color: transparent; }
    }
    .section-highlight {
      outline: 2px solid #facc15 !important;
      outline-offset: 4px !important;
      border-radius: 4px !important;
      animation: section-highlight-in 0.2s ease forwards;
    }
    .section-highlight-fade {
      outline: 2px solid transparent !important;
      outline-offset: 4px !important;
      border-radius: 4px !important;
      animation: section-highlight-out 0.3s ease forwards;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Temporarily highlight an element with a yellow ring for 2 seconds.
 * Uses CSS classes instead of inline styles to survive ProseMirror re-renders.
 */
function highlightElement(el: HTMLElement) {
  ensureHighlightStyle();
  el.classList.remove('section-highlight-fade');
  el.classList.add('section-highlight');

  setTimeout(() => {
    // Re-query in case ProseMirror recreated the element
    el.classList.remove('section-highlight');
    el.classList.add('section-highlight-fade');
    setTimeout(() => {
      el.classList.remove('section-highlight-fade');
    }, 300);
  }, 2000);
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
 * Scroll the editor viewport to a specific section and briefly highlight it.
 */
export function scrollToSection(sectionId: string) {
  const el = document.querySelector<HTMLElement>(
    `[data-section-id="${sectionId}"]`
  );
  if (!el) return;

  el.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Delay highlight so ProseMirror finishes any re-render triggered by scroll
  setTimeout(() => {
    const fresh = document.querySelector<HTMLElement>(
      `[data-section-id="${sectionId}"]`
    ) ?? el;
    highlightElement(fresh);
  }, 150);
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
 * Tries progressively looser strategies to handle validation descriptions
 * that don't directly match editor content.
 */
function findMatchingElement(heading: HTMLElement, siblings: HTMLElement[], searchText: string): HTMLElement | null {
  // Strategy 1: Direct substring match (existing behavior)
  const direct = searchInSiblings(siblings, searchText.slice(0, 80));
  if (direct) return direct;

  // Strategy 2: Extract keyword from marker labels ("TODO marker" → "TODO")
  const markerMatch = searchText.match(/^(\w+)\s+marker/i);
  if (markerMatch) {
    const found = searchInSiblings(siblings, markerMatch[1]);
    if (found) return found;
  }

  // Strategy 3: Extract text after colon ("TODO marker: TODO: Add executive..." → "TODO: Add executive")
  const colonIdx = searchText.indexOf(': ');
  if (colonIdx > 0) {
    const afterColon = searchText.slice(colonIdx + 2);
    const found = searchInSiblings(siblings, afterColon.slice(0, 40));
    if (found) return found;
  }

  // Strategy 4: Extract quoted text ("'The expected ROI...'" → "The expected ROI")
  const quoted = searchText.match(/['"]([^'"]{10,})['"]/);
  if (quoted) {
    const found = searchInSiblings(siblings, quoted[1].slice(0, 40));
    if (found) return found;
  }

  return null;
}

/**
 * Scroll to a specific issue within a section.
 * If searchText is provided, tries to find and highlight the matching paragraph/element
 * using multiple matching strategies. Falls back to highlighting the section heading.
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

  // Delay highlight so ProseMirror finishes any re-render triggered by scroll.
  // Re-query section heading in case ProseMirror recreated the DOM node.
  setTimeout(() => {
    if (targetEl === heading) {
      // We were highlighting the heading — re-query it
      const fresh = document.querySelector<HTMLElement>(
        `[data-section-id="${sectionId}"]`
      );
      if (fresh) highlightElement(fresh);
    } else {
      // We found a specific child element — highlight it directly
      highlightElement(targetEl);
    }
  }, 150);
}

/**
 * Extract content from all sections in the editor DOM.
 * Sections are identified by headings with data-section-id attributes.
 * Returns an array of { sectionId, html, text } for each section.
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

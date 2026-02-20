/**
 * Utilities for interacting with section-wrapped content in the Tiptap editor.
 * Sections are identified by headings with `data-section-id` attributes
 * (added via ProseMirror node decorations in document-editor.tsx).
 * A "section" spans from the heading to (but not including) the next heading
 * of the same or higher level.
 */

import { TextSelection } from '@tiptap/pm/state';
import { DOMSerializer } from '@tiptap/pm/model';
import { useEditorStore } from '@/lib/stores/editor-store';

export interface ExtractedSection {
  sectionId: string;
  html: string;
  text: string;
}

// Inject the highlight style once — used by ProseMirror decoration classes.
// Checks for existing element by ID to avoid duplicate <style> tags on HMR reload.
const HIGHLIGHT_STYLE_ID = 'documentor-section-highlight';
function ensureHighlightStyle() {
  if (document.getElementById(HIGHLIGHT_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = HIGHLIGHT_STYLE_ID;
  style.textContent = `
    .section-highlight {
      background-color: color-mix(in oklch, var(--warning) 15%, transparent) !important;
      box-shadow: inset 0 0 0 2px color-mix(in oklch, var(--warning) 60%, transparent) !important;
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
 * Find the nearest scrollable ancestor of an element.
 * Returns the element whose overflow allows scrolling, or null.
 */
function getScrollParent(el: HTMLElement): HTMLElement | null {
  let current = el.parentElement;
  while (current) {
    const style = getComputedStyle(current);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && current.scrollHeight > current.clientHeight) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * Scroll an element into view within its nearest scrollable ancestor only,
 * without moving the outer page/body.
 */
function scrollIntoContainer(el: HTMLElement, behavior: ScrollBehavior = 'smooth') {
  const container = getScrollParent(el);
  if (!container) return;

  const containerRect = container.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();

  // Calculate the offset to center the element within the container
  const offsetTop = elRect.top - containerRect.top + container.scrollTop;
  const targetScroll = offsetTop - container.clientHeight / 2 + elRect.height / 2;

  container.scrollTo({ top: targetScroll, behavior });
}

/**
 * Select the same block node that the highlight decoration targets.
 * Mirrors the highlight plugin's walk: finds the section heading, walks
 * sibling block nodes, and uses the same matchesSearch logic. Selects
 * the full text of the matched block node so the selection exactly matches
 * the yellow highlight. If no match is found, nothing is selected.
 */
function selectSectionContent(sectionId: string, searchText?: string) {
  if (!searchText) return;

  const editor = useEditorStore.getState().editor;
  if (!editor) return;

  const doc = editor.state.doc;

  // Same multi-strategy matching used by the highlight plugin
  function matchesSearch(nodeText: string, search: string): boolean {
    if (nodeText.includes(search.slice(0, 80))) return true;
    const markerMatch = search.match(/^(\w+)\s+marker/i);
    if (markerMatch && nodeText.includes(markerMatch[1])) return true;
    const colonIdx = search.indexOf(': ');
    if (colonIdx > 0 && nodeText.includes(search.slice(colonIdx + 2, colonIdx + 42))) return true;
    const quoted = search.match(/['"]([^'"]{10,})['"]/);
    if (quoted && nodeText.includes(quoted[1].slice(0, 40))) return true;
    return false;
  }

  // Find the heading for this section via DOM decorations
  let headingPos = -1;
  let headingLevel = 0;
  let headingSize = 0;

  doc.descendants((node, pos) => {
    if (headingPos >= 0) return false;
    if (node.type.name === 'heading') {
      const domEl = editor.view.nodeDOM(pos) as HTMLElement | null;
      if (domEl?.getAttribute('data-section-id') === sectionId) {
        headingPos = pos;
        headingLevel = node.attrs.level as number;
        headingSize = node.nodeSize;
        return false;
      }
    }
  });

  if (headingPos < 0) return;

  // Walk sibling block nodes after the heading — same logic as highlight plugin
  let searchPos = headingPos + headingSize;

  while (searchPos < doc.content.size) {
    const node = doc.nodeAt(searchPos);
    if (!node) break;

    // Stop at next heading of same or higher level
    if (node.type.name === 'heading') {
      const nextLevel = node.attrs.level as number;
      if (nextLevel <= headingLevel) break;
    }

    // Check if this node's text matches (same check as decoration plugin)
    const nodeText = node.textContent;
    if (nodeText && matchesSearch(nodeText, searchText)) {
      // Select the full text content of this block node
      const from = searchPos + 1;
      const to = searchPos + node.nodeSize - 1;
      if (from < to) {
        try {
          const tr = editor.state.tr.setSelection(TextSelection.create(doc, from, to));
          editor.view.dispatch(tr);
          editor.view.focus();
        } catch {
          // Position may not resolve to valid text; skip silently
        }
      }
      return;
    }

    searchPos += node.nodeSize;
  }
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

  scrollIntoContainer(el);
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

  scrollIntoContainer(targetEl);

  // Only highlight and select when navigating to a specific issue (searchText present)
  if (searchText) {
    ensureHighlightStyle();
    useEditorStore.getState().setHighlightTarget({ sectionId, searchText });
    selectSectionContent(sectionId, searchText);
  }
}

/**
 * Extract sections by walking a TipTap editor's document node tree.
 * Unlike extractSectionContent() which requires DOM data-section-id attributes,
 * this works for any editor (including the secondary editor which lacks decorations).
 * Sections are split at heading nodes — each heading starts a new section,
 * and the section ID is derived from the heading text (slugified).
 */
export function extractSectionsFromEditor(editor: import('@tiptap/react').Editor): ExtractedSection[] {
  const result: ExtractedSection[] = [];
  const doc = editor.state.doc;

  let currentHeading: string | null = null;
  let currentHtmlParts: string[] = [];
  let currentTextParts: string[] = [];

  function flush() {
    if (currentHeading !== null) {
      const sectionId = currentHeading;
      result.push({
        sectionId,
        html: currentHtmlParts.join(''),
        text: currentTextParts.join('\n'),
      });
    }
  }

  const serializer = DOMSerializer.fromSchema(editor.schema);

  doc.forEach((node) => {
    if (node.type.name === 'heading') {
      flush();
      currentHeading = node.textContent.trim();
      currentHtmlParts = [];
      currentTextParts = [];
    } else if (currentHeading !== null) {
      const domNode = serializer.serializeNode(node);
      const wrapper = document.createElement('div');
      wrapper.appendChild(domNode);
      currentHtmlParts.push(wrapper.innerHTML);
      currentTextParts.push(node.textContent);
    }
  });

  flush();
  return result;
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

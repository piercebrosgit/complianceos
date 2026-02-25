import DiffMatchPatch from 'diff-match-patch';

/**
 * Build inline diff HTML from original and proposed markdown strings.
 * Insertions get a green background, deletions get red with strikethrough.
 * Equal text passes through unchanged.
 */
export function buildDiffHtml(original: string, proposed: string): string {
  const dmp = new DiffMatchPatch();
  const diffs = dmp.diff_main(original, proposed);
  dmp.diff_cleanupSemantic(diffs);

  let html = '';
  for (const [op, text] of diffs) {
    // Escape HTML entities in the text
    const esc = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    if (op === DiffMatchPatch.DIFF_EQUAL) {
      html += esc;
    } else if (op === DiffMatchPatch.DIFF_DELETE) {
      html += `<span style="background-color: rgba(239,68,68,0.25); text-decoration: line-through">${esc}</span>`;
    } else if (op === DiffMatchPatch.DIFF_INSERT) {
      html += `<span style="background-color: rgba(34,197,94,0.25)">${esc}</span>`;
    }
  }

  return html;
}

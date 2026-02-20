import DiffMatchPatch from 'diff-match-patch';

export type LineType = 'equal' | 'added' | 'removed' | 'modified';

export interface DiffLine {
  type: LineType;
  leftNum: number | null;
  rightNum: number | null;
  leftText: string;
  rightText: string;
  leftHtml?: string;
  rightHtml?: string;
}

export function escape(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Compute word-level diff HTML for a pair of changed lines */
export function wordDiff(
  oldLine: string,
  newLine: string
): { leftHtml: string; rightHtml: string } {
  const dmp = new DiffMatchPatch();
  const diffs = dmp.diff_main(oldLine, newLine);
  dmp.diff_cleanupSemantic(diffs);

  let leftHtml = '';
  let rightHtml = '';

  for (const [op, text] of diffs) {
    const esc = escape(text);
    if (op === DiffMatchPatch.DIFF_EQUAL) {
      leftHtml += esc;
      rightHtml += esc;
    } else if (op === DiffMatchPatch.DIFF_DELETE) {
      leftHtml += `<span class="bg-red-500/30 rounded-sm px-px">${esc}</span>`;
    } else if (op === DiffMatchPatch.DIFF_INSERT) {
      rightHtml += `<span class="bg-green-500/30 rounded-sm px-px">${esc}</span>`;
    }
  }

  return { leftHtml, rightHtml };
}

/**
 * Build aligned side-by-side diff rows from two texts.
 */
export function buildDiffLines(leftText: string, rightText: string): DiffLine[] {
  const dmp = new DiffMatchPatch();
  const { chars1, chars2, lineArray } = dmp.diff_linesToChars_(
    leftText.split('\n').join('\n') + '\n',
    rightText.split('\n').join('\n') + '\n'
  );
  const diffs = dmp.diff_main(chars1, chars2, false);
  dmp.diff_cleanupSemantic(diffs);
  dmp.diff_charsToLines_(diffs, lineArray);

  const result: DiffLine[] = [];
  let leftNum = 0;
  let rightNum = 0;

  for (const [op, text] of diffs) {
    const lines = text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();

    if (op === DiffMatchPatch.DIFF_EQUAL) {
      for (const line of lines) {
        leftNum++;
        rightNum++;
        result.push({
          type: 'equal',
          leftNum,
          rightNum,
          leftText: line,
          rightText: line,
        });
      }
    } else if (op === DiffMatchPatch.DIFF_DELETE) {
      for (const line of lines) {
        leftNum++;
        result.push({
          type: 'removed',
          leftNum,
          rightNum: null,
          leftText: line,
          rightText: '',
        });
      }
    } else if (op === DiffMatchPatch.DIFF_INSERT) {
      let i = result.length - 1;
      let insertIdx = 0;

      while (i >= 0 && result[i].type === 'removed' && insertIdx < lines.length) {
        const row = result[i];
        const wd = wordDiff(row.leftText, lines[insertIdx]);
        rightNum++;
        row.type = 'modified';
        row.rightNum = rightNum;
        row.rightText = lines[insertIdx];
        row.leftHtml = wd.leftHtml;
        row.rightHtml = wd.rightHtml;
        i--;
        insertIdx++;
      }

      for (let j = insertIdx; j < lines.length; j++) {
        rightNum++;
        result.push({
          type: 'added',
          leftNum: null,
          rightNum,
          leftText: '',
          rightText: lines[j],
        });
      }
    }
  }

  return result;
}

export const ROW_COLORS: Record<LineType, { left: string; right: string }> = {
  equal: { left: '', right: '' },
  removed: { left: 'bg-red-500/15', right: 'bg-muted/20' },
  added: { left: 'bg-muted/20', right: 'bg-green-500/15' },
  modified: { left: 'bg-red-500/10', right: 'bg-green-500/10' },
};

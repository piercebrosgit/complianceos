export interface DiffSegment {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

/**
 * Compute a word-level diff between two strings using a simple LCS approach.
 * Returns an array of segments marking equal, added, and removed words.
 */
export function computeWordDiff(before: string, after: string): DiffSegment[] {
  const wordsA = tokenize(before);
  const wordsB = tokenize(after);

  // Build LCS table
  const m = wordsA.length;
  const n = wordsB.length;

  // Use 1D rolling array for space efficiency
  const prev = new Uint16Array(n + 1);
  const curr = new Uint16Array(n + 1);
  const lcs: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (wordsA[i - 1] === wordsB[j - 1]) {
        lcs[i][j] = lcs[i - 1][j - 1] + 1;
      } else {
        lcs[i][j] = Math.max(lcs[i - 1][j], lcs[i][j - 1]);
      }
    }
  }

  // Backtrack to build diff
  const segments: DiffSegment[] = [];
  let i = m;
  let j = n;

  const raw: DiffSegment[] = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && wordsA[i - 1] === wordsB[j - 1]) {
      raw.push({ type: 'equal', text: wordsA[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || lcs[i][j - 1] >= lcs[i - 1][j])) {
      raw.push({ type: 'added', text: wordsB[j - 1] });
      j--;
    } else {
      raw.push({ type: 'removed', text: wordsA[i - 1] });
      i--;
    }
  }

  raw.reverse();

  // Merge consecutive segments of the same type
  for (const seg of raw) {
    const last = segments[segments.length - 1];
    if (last && last.type === seg.type) {
      last.text += ' ' + seg.text;
    } else {
      segments.push({ ...seg });
    }
  }

  return segments;
}

function tokenize(text: string): string[] {
  return text.split(/(\s+)/).filter((t) => t.length > 0);
}

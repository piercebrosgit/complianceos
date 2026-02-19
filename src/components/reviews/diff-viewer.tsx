'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DiffViewerProps {
  oldText: string;
  newText: string;
  title?: string;
}

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  oldLineNo?: number;
  newLineNo?: number;
}

function computeDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const result: DiffLine[] = [];

  // Simple LCS-based diff
  const m = oldLines.length;
  const n = newLines.length;

  // Build LCS table
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to produce diff
  let i = m;
  let j = n;
  const stack: DiffLine[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      stack.push({
        type: 'unchanged',
        content: oldLines[i - 1],
        oldLineNo: i,
        newLineNo: j,
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      stack.push({
        type: 'added',
        content: newLines[j - 1],
        newLineNo: j,
      });
      j--;
    } else {
      stack.push({
        type: 'removed',
        content: oldLines[i - 1],
        oldLineNo: i,
      });
      i--;
    }
  }

  // Reverse because we built it backwards
  for (let k = stack.length - 1; k >= 0; k--) {
    result.push(stack[k]);
  }

  return result;
}

export function DiffViewer({ oldText, newText, title }: DiffViewerProps) {
  const diffLines = useMemo(() => computeDiff(oldText, newText), [oldText, newText]);

  return (
    <Card>
      {title && (
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="p-0">
        <div className="overflow-x-auto rounded-b-xl">
          <table className="w-full text-sm font-mono border-collapse">
            <tbody>
              {diffLines.map((line, idx) => (
                <tr
                  key={idx}
                  className={cn(
                    line.type === 'added' && 'bg-success-subtle-bg/50',
                    line.type === 'removed' && 'bg-destructive/10'
                  )}
                >
                  <td className="select-none text-right px-2 py-0.5 text-xs text-muted-foreground w-10 border-r">
                    {line.oldLineNo ?? ''}
                  </td>
                  <td className="select-none text-right px-2 py-0.5 text-xs text-muted-foreground w-10 border-r">
                    {line.newLineNo ?? ''}
                  </td>
                  <td className="select-none px-2 py-0.5 w-4 text-center text-xs">
                    {line.type === 'added' && (
                      <span className="text-success">+</span>
                    )}
                    {line.type === 'removed' && (
                      <span className="text-destructive">-</span>
                    )}
                  </td>
                  <td className="px-2 py-0.5 whitespace-pre-wrap break-all">
                    {line.content}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

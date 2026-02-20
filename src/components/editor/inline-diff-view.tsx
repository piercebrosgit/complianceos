'use client';

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useComparisonDiff } from '@/lib/hooks/use-comparison-diff';
import { useEditorScrollContext } from '@/components/editor/dockview/editor-scroll-context';
import { ROW_COLORS, escape } from '@/lib/utils/diff-utils';

interface InlineDiffViewProps {
  side: 'left' | 'right';
}

function LineNum({ num }: { num: number | null }) {
  return (
    <span className="inline-block w-10 text-right pr-2 text-muted-foreground/50 select-none shrink-0 text-[11px]">
      {num ?? ''}
    </span>
  );
}

export function InlineDiffView({ side }: InlineDiffViewProps) {
  const setComparisonMode = useEditorStore((s) => s.setComparisonMode);
  const { diffRows, stats, comparisonMode } = useComparisonDiff();
  const scrollCtx = useEditorScrollContext();

  if (!comparisonMode) return null;

  const isLeft = side === 'left';
  const diffRef = isLeft ? scrollCtx?.primaryDiffRef : scrollCtx?.secondaryDiffRef;

  return (
    <div className="flex flex-col h-full">
      {/* Stats bar */}
      <div className="flex items-center gap-3 px-3 py-1.5 border-b text-[11px] shrink-0">
        <span className="font-medium text-muted-foreground">Diff</span>
        {stats.added > 0 && (
          <span className="text-green-400">+{stats.added} added</span>
        )}
        {stats.removed > 0 && (
          <span className="text-red-400">-{stats.removed} removed</span>
        )}
        {stats.modified > 0 && (
          <span className="text-yellow-400">~{stats.modified} modified</span>
        )}
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs gap-1 px-2"
          onClick={() => setComparisonMode(false)}
        >
          <X className="h-3 w-3" />
          Exit Compare
        </Button>
      </div>

      {/* Diff lines */}
      <div ref={diffRef} className="flex-1 overflow-y-auto overflow-x-hidden font-mono text-[12px] leading-[20px] dark:bg-black/50">
        {diffRows.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
            Both editors must have documents loaded to compare.
          </div>
        ) : (
          diffRows.map((row, i) => {
            const bgColor = ROW_COLORS[row.type][isLeft ? 'left' : 'right'];
            const lineNum = isLeft ? row.leftNum : row.rightNum;
            const htmlContent = isLeft ? row.leftHtml : row.rightHtml;
            const textContent = isLeft ? row.leftText : row.rightText;

            // For added lines on left side or removed on right side, show empty placeholder
            const isEmpty = (isLeft && row.type === 'added') || (!isLeft && row.type === 'removed');

            return (
              <div
                key={i}
                className={`flex min-h-[20px] ${bgColor}`}
              >
                <LineNum num={lineNum} />
                <span className="flex-1 whitespace-pre-wrap break-all pr-2">
                  {row.type === 'modified' && htmlContent ? (
                    <span dangerouslySetInnerHTML={{ __html: htmlContent }} />
                  ) : isEmpty ? (
                    <span className="invisible">{'\u00A0'}</span>
                  ) : (
                    escape(textContent)
                  )}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

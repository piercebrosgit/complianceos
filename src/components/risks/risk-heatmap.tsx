'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  getRiskLevel,
  LIKELIHOOD_LABELS,
  IMPACT_LABELS,
  type RiskEntry,
  type HeatmapCell,
} from '@/types/risk';

interface RiskHeatmapProps {
  risks: RiskEntry[];
  onCellClick?: (likelihood: number, impact: number) => void;
}

function getCellBg(score: number): string {
  const level = getRiskLevel(score);
  switch (level) {
    case 'critical':
      return 'bg-destructive/20';
    case 'high':
      return 'bg-warning/20';
    case 'medium':
      return 'bg-brand/20';
    case 'low':
    default:
      return 'bg-success/20';
  }
}

export function RiskHeatmap({ risks, onCellClick }: RiskHeatmapProps) {
  const grid = useMemo(() => {
    // Build 5x5 grid: grid[likelihood][impact]
    const cells: HeatmapCell[][] = [];
    for (let l = 1; l <= 5; l++) {
      cells[l] = [];
      for (let i = 1; i <= 5; i++) {
        cells[l][i] = {
          likelihood: l,
          impact: i,
          count: 0,
          risks: [],
        };
      }
    }
    for (const risk of risks) {
      const l = risk.likelihood;
      const i = risk.impact;
      if (l >= 1 && l <= 5 && i >= 1 && i <= 5) {
        cells[l][i].count += 1;
        cells[l][i].risks.push(risk);
      }
    }
    return cells;
  }, [risks]);

  // Rows go from likelihood 5 (top) to 1 (bottom)
  const likelihoodRows = [5, 4, 3, 2, 1];
  const impactCols = [1, 2, 3, 4, 5];

  return (
    <div className="w-full max-w-xl">
      {/* Grid: 6 columns (1 label + 5 data) */}
      <div className="grid grid-cols-6 gap-1">
        {/* Top-left corner: empty */}
        <div className="flex items-end justify-center pb-1 text-xs font-medium text-muted-foreground">
          L / I
        </div>

        {/* Impact header labels */}
        {impactCols.map((i) => (
          <div
            key={`imp-${i}`}
            className="flex items-end justify-center pb-1 text-center text-xs font-medium text-muted-foreground"
          >
            {IMPACT_LABELS[i]}
          </div>
        ))}

        {/* Data rows */}
        {likelihoodRows.map((l) => (
          <>
            {/* Likelihood label */}
            <div
              key={`lbl-${l}`}
              className="flex items-center justify-end pr-2 text-xs font-medium text-muted-foreground"
            >
              {LIKELIHOOD_LABELS[l]}
            </div>

            {/* Cells */}
            {impactCols.map((i) => {
              const cell = grid[l]?.[i];
              const score = l * i;
              return (
                <button
                  key={`cell-${l}-${i}`}
                  type="button"
                  className={cn(
                    'flex aspect-square items-center justify-center rounded-md border text-xs font-semibold transition-colors hover:opacity-80',
                    getCellBg(score),
                    onCellClick && 'cursor-pointer',
                  )}
                  onClick={() => onCellClick?.(l, i)}
                  title={`Likelihood: ${l}, Impact: ${i}, Score: ${score}`}
                >
                  {cell && cell.count > 0 ? (
                    <span className="rounded-full bg-background/70 px-1.5 py-0.5 text-xs font-bold">
                      {cell.count}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/50">{score}</span>
                  )}
                </button>
              );
            })}
          </>
        ))}
      </div>

      {/* Axis labels */}
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className="rotate-0">Likelihood (rows) vs Impact (columns)</span>
      </div>
    </div>
  );
}

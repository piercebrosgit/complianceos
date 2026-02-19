'use client';

import { useMemo } from 'react';
import type { RiskSnapshot } from '@/types/risk';

interface RiskTrendChartProps {
  snapshots: RiskSnapshot[];
}

const LINE_COLORS = {
  total: '#6b7280',       // gray-500
  critical: '#ef4444',    // red-500 (destructive)
  high: '#f59e0b',        // amber-500 (warning)
  medium: '#3b82f6',      // blue-500 (brand)
  low: '#22c55e',         // green-500 (success)
} as const;

type SeriesKey = keyof typeof LINE_COLORS;

export function RiskTrendChart({ snapshots }: RiskTrendChartProps) {
  const chartData = useMemo(() => {
    if (!snapshots || snapshots.length === 0) return null;

    const sorted = [...snapshots].sort(
      (a, b) => new Date(a.snapshot_date).getTime() - new Date(b.snapshot_date).getTime(),
    );

    const series: Record<SeriesKey, number[]> = {
      total: [],
      critical: [],
      high: [],
      medium: [],
      low: [],
    };

    const labels: string[] = [];

    for (const snap of sorted) {
      labels.push(
        new Date(snap.snapshot_date).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
      );
      series.total.push(snap.total_risks ?? 0);
      series.critical.push(snap.critical_risks ?? 0);
      series.high.push(snap.high_risks ?? 0);
      series.medium.push(snap.medium_risks ?? 0);
      series.low.push(snap.low_risks ?? 0);
    }

    // Compute Y max across all series
    let maxVal = 0;
    for (const key of Object.keys(series) as SeriesKey[]) {
      for (const v of series[key]) {
        if (v > maxVal) maxVal = v;
      }
    }
    // Add 10% headroom, minimum 5
    maxVal = Math.max(Math.ceil(maxVal * 1.1), 5);

    return { series, labels, maxVal, count: sorted.length };
  }, [snapshots]);

  if (!chartData) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        No trend data yet
      </div>
    );
  }

  const { series, labels, maxVal, count } = chartData;

  const padding = { top: 20, right: 20, bottom: 40, left: 40 };
  const width = 600;
  const height = 300;
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const toX = (i: number) => padding.left + (count > 1 ? (i / (count - 1)) * plotW : plotW / 2);
  const toY = (v: number) => padding.top + plotH - (v / maxVal) * plotH;

  const buildPath = (values: number[]): string => {
    return values
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
      .join(' ');
  };

  // Y-axis ticks (5 ticks)
  const yTicks = Array.from({ length: 6 }, (_, i) => Math.round((maxVal / 5) * i));

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Risk trend chart"
      >
        {/* Grid lines */}
        {yTicks.map((tick) => (
          <g key={`ytick-${tick}`}>
            <line
              x1={padding.left}
              y1={toY(tick)}
              x2={width - padding.right}
              y2={toY(tick)}
              stroke="currentColor"
              strokeOpacity={0.1}
            />
            <text
              x={padding.left - 6}
              y={toY(tick) + 4}
              textAnchor="end"
              className="fill-muted-foreground"
              fontSize={10}
            >
              {tick}
            </text>
          </g>
        ))}

        {/* X-axis labels */}
        {labels.map((label, i) => (
          <text
            key={`xlabel-${i}`}
            x={toX(i)}
            y={height - 8}
            textAnchor="middle"
            className="fill-muted-foreground"
            fontSize={10}
          >
            {label}
          </text>
        ))}

        {/* Lines */}
        {(Object.keys(series) as SeriesKey[]).map((key) => (
          <path
            key={key}
            d={buildPath(series[key])}
            fill="none"
            stroke={LINE_COLORS[key]}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Data points */}
        {(Object.keys(series) as SeriesKey[]).map((key) =>
          series[key].map((v, i) => (
            <circle
              key={`${key}-${i}`}
              cx={toX(i)}
              cy={toY(v)}
              r={3}
              fill={LINE_COLORS[key]}
            />
          )),
        )}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
        {(Object.keys(LINE_COLORS) as SeriesKey[]).map((key) => (
          <div key={key} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: LINE_COLORS[key] }}
            />
            <span className="capitalize text-muted-foreground">{key}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

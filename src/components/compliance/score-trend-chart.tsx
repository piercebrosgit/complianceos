'use client';

interface ScoreTrendChartProps {
  data: Array<{ date: string; score: number }>;
  height?: number;
}

export function ScoreTrendChart({ data, height = 200 }: ScoreTrendChartProps) {
  if (!data || data.length < 2) {
    return (
      <div className="flex items-center justify-center text-muted-foreground text-sm" style={{ height }}>
        Not enough data for trend chart. Run assessments to build history.
      </div>
    );
  }

  const width = 600;
  const padding = { top: 20, right: 20, bottom: 30, left: 40 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const maxScore = 100;
  const minScore = 0;

  const points = data.map((d, i) => ({
    x: padding.left + (i / (data.length - 1)) * chartWidth,
    y: padding.top + chartHeight - ((d.score - minScore) / (maxScore - minScore)) * chartHeight,
    date: d.date,
    score: d.score,
  }));

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = pathD + ` L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="xMidYMid meet">
      {/* Grid lines */}
      {[0, 25, 50, 75, 100].map((v) => {
        const y = padding.top + chartHeight - (v / 100) * chartHeight;
        return (
          <g key={v}>
            <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} className="stroke-muted" strokeDasharray="4 4" strokeWidth={0.5} />
            <text x={padding.left - 5} y={y + 4} textAnchor="end" className="fill-muted-foreground" fontSize={10}>{v}%</text>
          </g>
        );
      })}

      {/* Area fill */}
      <path d={areaD} className="fill-brand/10" />

      {/* Line */}
      <path d={pathD} fill="none" className="stroke-brand" strokeWidth={2} />

      {/* Points */}
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} className="fill-brand" />
      ))}

      {/* X-axis labels */}
      {points.filter((_, i) => i === 0 || i === points.length - 1 || i === Math.floor(points.length / 2)).map((p, i) => (
        <text key={i} x={p.x} y={height - 5} textAnchor="middle" className="fill-muted-foreground" fontSize={10}>
          {new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </text>
      ))}
    </svg>
  );
}

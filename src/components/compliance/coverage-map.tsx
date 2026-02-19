'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { api } from '@/lib/utils/api-client';
import type { CoverageMap as CoverageMapType } from '@/types/compliance';

export function CoverageMap() {
  const [coverage, setCoverage] = useState<CoverageMapType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<CoverageMapType>('/compliance/coverage').then(({ data }) => {
      setCoverage(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="text-center py-12 text-muted-foreground">Loading coverage map...</div>;
  if (!coverage) return <div className="text-center py-12 text-muted-foreground">No coverage data available.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="text-left p-2 border-b font-medium">Domain</th>
            {coverage.frameworks.map((f) => (
              <th key={f.id} className="text-center p-2 border-b font-medium text-xs">{f.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {coverage.domains.map((domain) => (
            <tr key={domain}>
              <td className="p-2 border-b text-sm">{domain}</td>
              {coverage.frameworks.map((fw) => {
                const cell = coverage.cells[domain]?.[fw.id];
                const covered = cell?.covered ?? false;
                return (
                  <td key={fw.id} className="p-1 border-b text-center">
                    <div
                      className={cn(
                        'w-8 h-8 mx-auto rounded-md flex items-center justify-center text-xs font-medium',
                        covered ? 'bg-success/20 text-success' : 'bg-destructive/10 text-destructive'
                      )}
                      title={`${domain} / ${fw.label}: ${covered ? 'covered' : 'missing'}${cell?.policies.length ? ` (${cell.policies.length} ${cell.policies.length === 1 ? 'policy' : 'policies'})` : ''}`}
                    >
                      {covered ? 'OK' : 'X'}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

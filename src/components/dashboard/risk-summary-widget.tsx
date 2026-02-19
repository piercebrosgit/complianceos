'use client';

import { useState, useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import type { RiskEntry } from '@/types/risk';
import { getRiskLevel, getRiskLevelColor } from '@/types/risk';

export function RiskSummaryWidget({ className }: { className?: string }) {
  const [risks, setRisks] = useState<RiskEntry[]>([]);

  useEffect(() => {
    api.get<RiskEntry[]>('/risks').then(({ data }) => {
      setRisks(data ?? []);
    });
  }, []);

  const openRisks = risks.filter((r) => r.status !== 'closed');
  const criticalCount = openRisks.filter((r) => r.risk_score >= 20).length;
  const highCount = openRisks.filter(
    (r) => r.risk_score >= 12 && r.risk_score < 20,
  ).length;

  const categoryMap = openRisks.reduce<Record<string, number>>((acc, r) => {
    const cat = r.category ?? 'Uncategorized';
    acc[cat] = (acc[cat] ?? 0) + 1;
    return acc;
  }, {});

  const categories = Object.entries(categoryMap).sort(
    ([, a], [, b]) => b - a,
  );

  const maxCategoryCount = categories.length
    ? Math.max(...categories.map(([, c]) => c))
    : 0;

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-brand" /> Risk Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        {risks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground">
            <ShieldAlert className="h-8 w-8" />
            <p className="text-sm">No risks in register</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary counts */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-md bg-muted px-2 py-2">
                <p className="text-2xl font-bold">{openRisks.length}</p>
                <p className="text-xs text-muted-foreground">Open</p>
              </div>
              <div className="rounded-md bg-destructive/10 px-2 py-2">
                <p className="text-2xl font-bold text-destructive">
                  {criticalCount}
                </p>
                <p className="text-xs text-destructive">Critical</p>
              </div>
              <div className="rounded-md bg-warning-subtle-bg px-2 py-2">
                <p className="text-2xl font-bold text-warning-subtle-text">
                  {highCount}
                </p>
                <p className="text-xs text-warning-subtle-text">High</p>
              </div>
            </div>

            {/* By-category breakdown */}
            {categories.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  By Category
                </p>
                {categories.map(([category, count]) => (
                  <div key={category} className="flex items-center gap-2">
                    <span className="text-xs truncate w-24">{category}</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand transition-all"
                        style={{
                          width: `${(count / maxCategoryCount) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-6 text-right">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

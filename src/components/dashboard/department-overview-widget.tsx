'use client';

import { useState, useEffect } from 'react';
import { Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/utils/api-client';
import type { Department, Policy, PolicyStatus } from '@/types/policy';

const statusBadge: Record<string, { label: string; className: string }> = {
  published: { label: 'Published', className: 'bg-success-subtle-bg text-success-subtle-text' },
  approved: { label: 'Approved', className: 'bg-success-subtle-bg text-success-subtle-text' },
  draft: { label: 'Draft', className: 'bg-warning-subtle-bg text-warning-subtle-text' },
  in_review: { label: 'In Review', className: 'bg-brand-subtle-bg text-brand-subtle-text' },
  needs_update: { label: 'Needs Update', className: 'bg-destructive/10 text-destructive' },
  retired: { label: 'Retired', className: 'bg-muted text-muted-foreground' },
};

interface DepartmentSummary {
  department: Department;
  total: number;
  breakdown: Partial<Record<PolicyStatus, number>>;
}

export function DepartmentOverviewWidget({ className }: { className?: string }) {
  const [summaries, setSummaries] = useState<DepartmentSummary[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<Department[]>('/departments'),
      api.get<Policy[]>('/policies'),
    ]).then(([deptRes, policyRes]) => {
      if (deptRes.data && policyRes.data) {
        const deptMap = new Map<string, Department>();
        for (const d of deptRes.data) deptMap.set(d.id, d);

        const grouped = new Map<string, Policy[]>();
        for (const p of policyRes.data) {
          const list = grouped.get(p.department_id) || [];
          list.push(p);
          grouped.set(p.department_id, list);
        }

        const results: DepartmentSummary[] = [];
        for (const [deptId, policies] of grouped) {
          const dept = deptMap.get(deptId);
          if (!dept) continue;

          const breakdown: Partial<Record<PolicyStatus, number>> = {};
          for (const p of policies) {
            breakdown[p.status] = (breakdown[p.status] || 0) + 1;
          }

          results.push({ department: dept, total: policies.length, breakdown });
        }

        results.sort((a, b) => b.total - a.total);
        setSummaries(results.slice(0, 5));
      }
    });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Building2 className="h-4 w-4 text-brand" />
          Department Overview
        </CardTitle>
      </CardHeader>
      <CardContent>
        {summaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Building2 className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No departments yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {summaries.map((s) => (
              <div
                key={s.department.id}
                className="rounded-lg border p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{s.department.name}</p>
                  <span className="text-xs text-muted-foreground">
                    {s.total} {s.total === 1 ? 'policy' : 'policies'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.entries(s.breakdown) as [PolicyStatus, number][]).map(
                    ([status, count]) => {
                      const config = statusBadge[status];
                      if (!config) return null;
                      return (
                        <Badge
                          key={status}
                          variant="secondary"
                          className={cn('text-xs', config.className)}
                        >
                          {config.label}: {count}
                        </Badge>
                      );
                    }
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

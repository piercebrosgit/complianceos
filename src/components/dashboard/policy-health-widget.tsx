'use client';

import { useState, useEffect } from 'react';
import { Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/utils/api-client';
import type { Policy, PolicyStatus } from '@/types/policy';

const statusConfig: Record<PolicyStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-warning-subtle-bg text-warning-subtle-text' },
  in_review: { label: 'In Review', className: 'bg-brand-subtle-bg text-brand-subtle-text' },
  approved: { label: 'Approved', className: 'bg-success-subtle-bg text-success-subtle-text' },
  published: { label: 'Published', className: 'bg-success-subtle-bg text-success-subtle-text' },
  needs_update: { label: 'Needs Update', className: 'bg-destructive/10 text-destructive' },
  retired: { label: 'Retired', className: 'bg-muted text-muted-foreground' },
};

const allStatuses: PolicyStatus[] = ['draft', 'in_review', 'approved', 'published', 'needs_update', 'retired'];

export function PolicyHealthWidget({ className }: { className?: string }) {
  const [counts, setCounts] = useState<Record<PolicyStatus, number>>({
    draft: 0,
    in_review: 0,
    approved: 0,
    published: 0,
    needs_update: 0,
    retired: 0,
  });
  const [total, setTotal] = useState(0);

  useEffect(() => {
    api.get<Policy[]>('/policies').then(({ data }) => {
      if (data) {
        const c: Record<string, number> = {};
        for (const s of allStatuses) c[s] = 0;
        for (const p of data) {
          c[p.status] = (c[p.status] || 0) + 1;
        }
        setCounts(c as Record<PolicyStatus, number>);
        setTotal(data.length);
      }
    });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Shield className="h-4 w-4 text-brand" />
          Policy Health
        </CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Shield className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No policies yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-2xl font-bold">{total}</p>
            <p className="text-xs text-muted-foreground -mt-2">Total policies</p>

            {/* Status bar */}
            <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
              {allStatuses.map((s) =>
                counts[s] > 0 ? (
                  <div
                    key={s}
                    className={cn('h-full rounded-full', statusConfig[s].className)}
                    style={{ width: `${(counts[s] / total) * 100}%` }}
                  />
                ) : null
              )}
            </div>

            {/* Badge breakdown */}
            <div className="flex flex-wrap gap-2">
              {allStatuses.map((s) =>
                counts[s] > 0 ? (
                  <Badge
                    key={s}
                    variant="secondary"
                    className={cn('text-xs', statusConfig[s].className)}
                  >
                    {statusConfig[s].label}: {counts[s]}
                  </Badge>
                ) : null
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LifecycleBar } from './lifecycle-bar';
import type { Policy, PolicyStatus } from '@/types/policy';

const STATUS_VARIANT: Record<PolicyStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  in_review: 'bg-brand-subtle-bg text-brand-subtle-text',
  approved: 'bg-success-subtle-bg text-success-subtle-text',
  published: 'bg-success-subtle-bg text-success-subtle-text',
  needs_update: 'bg-warning-subtle-bg text-warning-subtle-text',
  retired: 'bg-muted text-muted-foreground',
};

export function PolicyCard({ policy }: { policy: Policy }) {
  return (
    <Link href={`/policies/${policy.id}`}>
      <Card className="hover:border-brand/50 transition-colors cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base line-clamp-1">{policy.title}</CardTitle>
            <Badge className={STATUS_VARIANT[policy.status]} variant="secondary">
              {policy.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {policy.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">{policy.description}</p>
          )}
          <div className="flex gap-2 flex-wrap">
            <Badge variant="outline">{policy.domain}</Badge>
            {policy.department?.name && (
              <Badge variant="outline">{policy.department.name}</Badge>
            )}
          </div>
          <LifecycleBar status={policy.status} />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>v{policy.version}</span>
            {policy.next_review_at && (
              <span>Review: {new Date(policy.next_review_at).toLocaleDateString()}</span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

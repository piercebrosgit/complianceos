'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LifecycleBar } from '@/components/policies/lifecycle-bar';
import { usePolicyForDocument } from '@/lib/hooks/use-policy-for-document';
import type { PolicyStatus } from '@/types/policy';

const STATUS_VARIANT: Record<PolicyStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  in_review: 'bg-brand-subtle-bg text-brand-subtle-text',
  approved: 'bg-success-subtle-bg text-success-subtle-text',
  published: 'bg-success-subtle-bg text-success-subtle-text',
  needs_update: 'bg-warning-subtle-bg text-warning-subtle-text',
  retired: 'bg-muted text-muted-foreground',
};

interface PolicyContextWidgetProps {
  documentId: string;
}

export function PolicyContextWidget({ documentId }: PolicyContextWidgetProps) {
  const { policy, policyDocs, loading, error } = usePolicyForDocument(documentId);

  if (loading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Loading policy context...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!policy) {
    return (
      <div className="p-4 space-y-2">
        <p className="text-sm text-muted-foreground">
          This document is not linked to any policy.
        </p>
        <Link href="/policies" className="text-sm text-brand hover:underline">
          Go to Policies
        </Link>
      </div>
    );
  }

  const otherDocs = policyDocs.filter((d) => d.document_id !== documentId);

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm line-clamp-2">{policy.title}</CardTitle>
            <Badge className={STATUS_VARIANT[policy.status]} variant="secondary">
              {policy.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {policy.description && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {policy.description}
            </p>
          )}

          <div className="flex gap-1.5 flex-wrap">
            <Badge variant="outline" className="text-xs">{policy.domain}</Badge>
            {policy.department?.name && (
              <Badge variant="outline" className="text-xs">{policy.department.name}</Badge>
            )}
          </div>

          <LifecycleBar status={policy.status} />

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>v{policy.version}</span>
            {policy.next_review_at && (
              <span>Review: {new Date(policy.next_review_at).toLocaleDateString()}</span>
            )}
          </div>

          <Link
            href={`/policies/${policy.id}`}
            className="block text-xs text-brand hover:underline"
          >
            View policy details
          </Link>
        </CardContent>
      </Card>

      {otherDocs.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Other documents in this policy
          </h4>
          <ul className="space-y-1">
            {otherDocs.map((pd) => (
              <li key={pd.id}>
                <Link
                  href={`/editor?doc=${pd.document_id}`}
                  className="text-sm text-foreground hover:text-brand hover:underline flex items-center gap-2"
                >
                  <span className="truncate">{pd.documents?.title ?? pd.document_id}</span>
                  <Badge variant="outline" className="text-xs shrink-0">
                    {pd.document_role}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

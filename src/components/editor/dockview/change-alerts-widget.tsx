'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import { usePolicyForDocument } from '@/lib/hooks/use-policy-for-document';
import type { ChangeEvent, ChangeSeverity } from '@/types/change';

const SEVERITY_VARIANT: Record<ChangeSeverity, string> = {
  critical: 'bg-destructive text-destructive-foreground',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-muted text-muted-foreground',
  informational: 'bg-muted text-muted-foreground',
};

interface ChangeAlertsWidgetProps {
  documentId: string;
}

export function ChangeAlertsWidget({ documentId }: ChangeAlertsWidgetProps) {
  const { policy, loading: policyLoading, error: policyError } = usePolicyForDocument(documentId);
  const [changes, setChanges] = useState<ChangeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchChanges = useCallback(async (signal?: AbortSignal) => {
    if (policyLoading) return;
    if (policyError) {
      setError(policyError);
      setLoading(false);
      return;
    }
    if (!policy) {
      setChanges([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data: allChanges, error: changesErr } = await api.get<ChangeEvent[]>(
      '/changes',
      { signal }
    );
    if (signal?.aborted) return;

    if (changesErr || !allChanges) {
      setError(changesErr ?? 'Failed to load changes');
      setLoading(false);
      return;
    }

    const relevantChanges = allChanges.filter((c) => {
      const isUnresolved = c.status !== 'resolved' && c.status !== 'dismissed';
      const affectsDomain = c.affected_domains.includes(policy.domain);
      return isUnresolved && affectsDomain;
    });

    setChanges(relevantChanges);
    setLoading(false);
  }, [policy, policyLoading, policyError]);

  useEffect(() => {
    const controller = new AbortController();
    fetchChanges(controller.signal);
    return () => { controller.abort(); };
  }, [fetchChanges]);

  if (loading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Loading change alerts...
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
      <div className="p-4 text-sm text-muted-foreground">
        Link this document to a policy to see change alerts.
      </div>
    );
  }

  if (changes.length === 0) {
    return (
      <div className="p-4 space-y-2">
        <p className="text-sm text-muted-foreground">No change alerts.</p>
        <Link href="/monitor" className="text-xs text-brand hover:underline">
          Open Change Monitor
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Change Alerts
        </h4>
        <Badge variant="outline" className="text-xs">
          {changes.length} alert{changes.length !== 1 ? 's' : ''}
        </Badge>
      </div>

      <div className="space-y-2">
        {changes.map((change) => (
          <Card key={change.id}>
            <CardHeader className="py-2 px-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-sm line-clamp-2">{change.title}</CardTitle>
                <Badge className={SEVERITY_VARIANT[change.severity]} variant="secondary">
                  {change.severity}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-2 pt-0 space-y-1.5">
              {change.summary && (
                <p className="text-xs text-muted-foreground line-clamp-3">
                  {change.summary}
                </p>
              )}
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-xs">
                  {change.event_type.replace('_', ' ')}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {new Date(change.detected_at).toLocaleDateString()}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Link href="/monitor" className="block text-xs text-brand hover:underline">
        View all in Change Monitor
      </Link>
    </div>
  );
}

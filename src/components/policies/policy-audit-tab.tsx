'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/utils/api-client';
import type { AuditLogEntry } from '@/types/policy';

export function PolicyAuditTab({ policyId }: { policyId: string }) {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<AuditLogEntry[]>(`/policies/${policyId}/audit`).then(({ data }) => {
      setEntries(data ?? []);
      setLoading(false);
    });
  }, [policyId]);

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading audit trail...</div>;

  return (
    <div className="space-y-4">
      <h3 className="font-medium">Audit Trail ({entries.length})</h3>
      {entries.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No audit entries yet.</div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div key={entry.id} className="flex items-center gap-3 py-2 border-b last:border-0">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{entry.action}</p>
                <p className="text-xs text-muted-foreground">
                  by {entry.user?.display_name ?? 'System'} — {new Date(entry.created_at).toLocaleString()}
                </p>
              </div>
              <Badge variant="outline" className="text-xs">{entry.resource_type}</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

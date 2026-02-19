'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle, Check, X, Send } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import type { ChangeImpact } from '@/types/change';

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-muted text-muted-foreground',
  informational: 'bg-muted text-muted-foreground',
};

export function PolicyChangesTab({ policyId }: { policyId: string }) {
  const [impacts, setImpacts] = useState<ChangeImpact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch change impacts for this policy via a query
    api.get<ChangeImpact[]>(`/policies/${policyId}/audit?resource_type=change_impact`).then(({ data }) => {
      setImpacts(data ?? []);
      setLoading(false);
    });
  }, [policyId]);

  async function handleAction(impactId: string, changeEventId: string, action: string) {
    const { error } = await api.patch(`/changes/${changeEventId}/impacts/${impactId}`, { action_taken: action });
    if (error) { toast.error(error); return; }
    setImpacts((prev) => prev.map((i) => i.id === impactId ? { ...i, action_taken: action as ChangeImpact['action_taken'] } : i));
    toast.success('Action recorded.');
  }

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading changes...</div>;

  return (
    <div className="space-y-4">
      <h3 className="font-medium">Change Impacts ({impacts.length})</h3>
      {impacts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No change impacts for this policy.</div>
      ) : (
        <div className="space-y-3">
          {impacts.map((impact) => (
            <Card key={impact.id}>
              <CardContent className="py-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span className="font-medium text-sm">{impact.impact_summary ?? 'Impact assessment pending'}</span>
                  </div>
                  <Badge className={SEVERITY_COLORS['medium']} variant="secondary">
                    {impact.action_taken}
                  </Badge>
                </div>
                {impact.action_taken === 'none' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleAction(impact.id, impact.change_event_id, 'dismissed')}>
                      <X className="h-3 w-3 mr-1" />Dismiss
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleAction(impact.id, impact.change_event_id, 'review_requested')}>
                      <Send className="h-3 w-3 mr-1" />Request Review
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

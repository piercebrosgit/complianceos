'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, AlertTriangle, CheckCircle, Eye, XCircle } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import type { ChangeEvent, ChangeSeverity, ChangeEventStatus } from '@/types/change';

const SEVERITY_COLORS: Record<ChangeSeverity, string> = {
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-muted text-muted-foreground',
  informational: 'bg-muted text-muted-foreground',
};

const STATUS_COLORS: Record<ChangeEventStatus, string> = {
  new: 'bg-brand-subtle-bg text-brand-subtle-text',
  acknowledged: 'bg-muted text-muted-foreground',
  in_progress: 'bg-warning-subtle-bg text-warning-subtle-text',
  resolved: 'bg-success-subtle-bg text-success-subtle-text',
  dismissed: 'bg-muted text-muted-foreground',
};

export function ChangeFeed() {
  const [events, setEvents] = useState<ChangeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get<ChangeEvent[]>('/changes').then(({ data }) => {
      setEvents(data ?? []);
      setLoading(false);
    });
  }, []);

  async function handleAction(eventId: string, status: string) {
    const { error } = await api.patch(`/changes/${eventId}`, { status });
    if (error) { toast.error(error); return; }
    setEvents((prev) => prev.map((e) => e.id === eventId ? { ...e, status: status as ChangeEventStatus } : e));
    toast.success(`Event ${status}.`);
  }

  const filtered = events.filter((e) =>
    !search || e.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="text-center py-12 text-muted-foreground">Loading changes...</div>;

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search changes..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          {search ? 'No changes match your search.' : 'No change events yet.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((event) => (
            <Card key={event.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <CardTitle className="text-base">{event.title}</CardTitle>
                  </div>
                  <div className="flex gap-1">
                    <Badge className={SEVERITY_COLORS[event.severity]} variant="secondary">{event.severity}</Badge>
                    <Badge className={STATUS_COLORS[event.status]} variant="secondary">{event.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {event.summary && <p className="text-sm text-muted-foreground">{event.summary}</p>}
                <div className="flex gap-1 flex-wrap">
                  <Badge variant="outline">{event.event_type.replace('_', ' ')}</Badge>
                  {event.affected_domains.map((d) => (
                    <Badge key={d} variant="outline" className="text-xs">{d}</Badge>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{new Date(event.detected_at).toLocaleString()}</span>
                  {event.status === 'new' && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => handleAction(event.id, 'acknowledged')}>
                        <Eye className="h-3 w-3 mr-1" />Acknowledge
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleAction(event.id, 'dismissed')}>
                        <XCircle className="h-3 w-3 mr-1" />Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/utils/api-client';
import type { ChangeEvent, ChangeSeverity } from '@/types/change';

const severityColors: Record<ChangeSeverity, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-muted text-muted-foreground',
  informational: 'bg-muted text-muted-foreground',
};

function relativeDate(dateStr: string): string {
  const now = new Date();
  const target = new Date(dateStr);
  const diffMs = now.getTime() - target.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
}

export function RecentChangesWidget({ className }: { className?: string }) {
  const [changes, setChanges] = useState<ChangeEvent[]>([]);

  useEffect(() => {
    api.get<ChangeEvent[]>('/changes?limit=5').then(({ data }) => {
      if (data) setChanges(data.slice(0, 5));
    });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Bell className="h-4 w-4 text-brand" />
          Recent Changes
        </CardTitle>
      </CardHeader>
      <CardContent>
        {changes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Bell className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No recent changes</p>
          </div>
        ) : (
          <div className="space-y-2">
            {changes.map((change) => (
              <Link
                key={change.id}
                href="/monitor"
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors min-h-[48px]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{change.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {relativeDate(change.detected_at)}
                  </p>
                </div>
                <Badge
                  variant="secondary"
                  className={cn('text-xs ml-2 shrink-0 capitalize', severityColors[change.severity])}
                >
                  {change.severity}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CalendarClock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/utils/api-client';
import type { Policy } from '@/types/policy';

function relativeDate(dateStr: string): string {
  const now = new Date();
  const target = new Date(dateStr);
  const diffMs = target.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < -1) return `${Math.abs(diffDays)} days overdue`;
  if (diffDays === -1) return '1 day overdue';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays <= 7) return `In ${diffDays} days`;
  if (diffDays <= 30) return `In ${Math.ceil(diffDays / 7)} weeks`;
  return `In ${Math.ceil(diffDays / 30)} months`;
}

export function UpcomingReviewsWidget({ className }: { className?: string }) {
  const [policies, setPolicies] = useState<Policy[]>([]);

  useEffect(() => {
    api.get<Policy[]>('/policies').then(({ data }) => {
      if (data) {
        const now = new Date();
        const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

        const upcoming = data
          .filter((p) => {
            if (!p.next_review_at) return false;
            const reviewDate = new Date(p.next_review_at);
            return reviewDate <= thirtyDaysFromNow;
          })
          .sort((a, b) => {
            const aDate = new Date(a.next_review_at!).getTime();
            const bDate = new Date(b.next_review_at!).getTime();
            return aDate - bDate;
          })
          .slice(0, 5);

        setPolicies(upcoming);
      }
    });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-brand" />
          Upcoming Reviews
        </CardTitle>
      </CardHeader>
      <CardContent>
        {policies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CalendarClock className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No upcoming reviews</p>
          </div>
        ) : (
          <div className="space-y-2">
            {policies.map((policy) => {
              const isOverdue = new Date(policy.next_review_at!) < new Date();
              return (
                <Link
                  key={policy.id}
                  href={`/policies/${policy.id}`}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors min-h-[48px]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{policy.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {relativeDate(policy.next_review_at!)}
                    </p>
                  </div>
                  {isOverdue && (
                    <Badge
                      variant="secondary"
                      className="bg-destructive/10 text-destructive text-xs ml-2 shrink-0"
                    >
                      Overdue
                    </Badge>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

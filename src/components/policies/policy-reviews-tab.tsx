'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { api } from '@/lib/utils/api-client';
import type { PolicyReview } from '@/types/policy';

const REVIEW_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-muted text-muted-foreground',
  in_progress: 'bg-brand-subtle-bg text-brand-subtle-text',
  approved: 'bg-success-subtle-bg text-success-subtle-text',
  changes_requested: 'bg-warning-subtle-bg text-warning-subtle-text',
  rejected: 'bg-destructive/10 text-destructive',
};

export function PolicyReviewsTab({ policyId }: { policyId: string }) {
  const [reviews, setReviews] = useState<PolicyReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<PolicyReview[]>(`/policies/${policyId}/reviews`).then(({ data }) => {
      setReviews(data ?? []);
      setLoading(false);
    });
  }, [policyId]);

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading reviews...</div>;

  return (
    <div className="space-y-4">
      <h3 className="font-medium">Review History ({reviews.length})</h3>
      {reviews.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No reviews yet.</div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <Card key={review.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {review.reviewer?.display_name?.[0]?.toUpperCase() ?? '?'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{review.reviewer?.display_name ?? 'Unknown'}</span>
                  </div>
                  <Badge className={REVIEW_STATUS_COLORS[review.status]} variant="secondary">
                    {review.status.replace('_', ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>Type: {review.review_type}</p>
                  {review.summary && <p>{review.summary}</p>}
                  <p className="text-xs">
                    {new Date(review.created_at).toLocaleDateString()}
                    {review.completed_at && ` — Completed ${new Date(review.completed_at).toLocaleDateString()}`}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

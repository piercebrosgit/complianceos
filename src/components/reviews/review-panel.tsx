'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import { CheckCircle, XCircle, Play } from 'lucide-react';
import type { PolicyReview } from '@/types/policy';

const REVIEW_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-muted text-muted-foreground',
  in_progress: 'bg-brand-subtle-bg text-brand-subtle-text',
  approved: 'bg-success-subtle-bg text-success-subtle-text',
  changes_requested: 'bg-warning-subtle-bg text-warning-subtle-text',
  rejected: 'bg-destructive/10 text-destructive',
};

function getInitials(name?: string) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

interface ReviewPanelProps {
  policyId: string;
  reviewId: string;
}

export function ReviewPanel({ policyId, reviewId }: ReviewPanelProps) {
  const [review, setReview] = useState<PolicyReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogType, setDialogType] = useState<'approve' | 'changes' | null>(null);
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<PolicyReview>(`/reviews/${reviewId}`)
      .then(({ data }) => {
        setReview(data ?? null);
        setLoading(false);
      });
  }, [reviewId]);

  async function handleStatusChange(status: string, reviewSummary?: string) {
    setSubmitting(true);
    const { data, error } = await api.patch<PolicyReview>(`/reviews/${reviewId}`, {
      status,
      ...(reviewSummary ? { summary: reviewSummary } : {}),
    });
    setSubmitting(false);

    if (error) {
      toast.error(error);
      return;
    }

    if (data) {
      setReview(data);
      toast.success(`Review ${status.replace('_', ' ')} successfully.`);
    }

    setDialogType(null);
    setSummary('');
  }

  if (loading) {
    return (
      <div className="text-center py-8 text-muted-foreground">Loading review...</div>
    );
  }

  if (!review) {
    return (
      <div className="text-center py-8 text-muted-foreground">Review not found.</div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Review Details</CardTitle>
            <Badge
              className={REVIEW_STATUS_COLORS[review.status]}
              variant="secondary"
            >
              {review.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-muted-foreground">Type</p>
              <p className="font-medium">{review.review_type.replace('_', ' ')}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground">Created</p>
              <p className="font-medium">
                {new Date(review.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Reviewer:</span>
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {getInitials(review.reviewer?.display_name)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">
                {review.reviewer?.display_name ?? 'Unknown'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Initiated by:</span>
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {getInitials(review.initiator?.display_name)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">
                {review.initiator?.display_name ?? 'Unknown'}
              </span>
            </div>
          </div>

          {review.summary && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Summary</p>
              <p className="text-sm">{review.summary}</p>
            </div>
          )}

          {review.completed_at && (
            <p className="text-xs text-muted-foreground">
              Completed {new Date(review.completed_at).toLocaleDateString()}
            </p>
          )}

          {/* Action buttons based on status */}
          {review.status === 'pending' && (
            <Button
              size="sm"
              onClick={() => handleStatusChange('in_progress')}
              disabled={submitting}
            >
              <Play className="h-4 w-4 mr-1" />
              Start Review
            </Button>
          )}

          {review.status === 'in_progress' && (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="bg-success text-white hover:bg-success/90"
                onClick={() => setDialogType('approve')}
                disabled={submitting}
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialogType('changes')}
                disabled={submitting}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Request Changes
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Approve Dialog */}
      <Dialog open={dialogType === 'approve'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Review</DialogTitle>
            <DialogDescription>
              Optionally provide a summary for this approval.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Summary (optional)"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)}>
              Cancel
            </Button>
            <Button
              className="bg-success text-white hover:bg-success/90"
              onClick={() => handleStatusChange('approved', summary || undefined)}
              disabled={submitting}
            >
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request Changes Dialog */}
      <Dialog open={dialogType === 'changes'} onOpenChange={() => setDialogType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Changes</DialogTitle>
            <DialogDescription>
              Provide a summary describing the changes needed.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Describe the changes needed..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogType(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleStatusChange('changes_requested', summary || undefined)}
              disabled={submitting}
            >
              Request Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

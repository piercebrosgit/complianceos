'use client';

import { useEffect, useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import { usePolicyForDocument } from '@/lib/hooks/use-policy-for-document';
import type { PolicyReview, ReviewComment } from '@/types/policy';

interface ReviewCommentsWidgetProps {
  documentId: string;
}

export function ReviewCommentsWidget({ documentId }: ReviewCommentsWidgetProps) {
  const { policy, loading: policyLoading, error: policyError } = usePolicyForDocument(documentId);
  const [activeReview, setActiveReview] = useState<PolicyReview | null>(null);
  const [comments, setComments] = useState<ReviewComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReviewData = useCallback(async (signal?: AbortSignal) => {
    if (policyLoading) return;
    if (policyError) {
      setError(policyError);
      setLoading(false);
      return;
    }
    if (!policy) {
      setActiveReview(null);
      setComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data: reviews, error: reviewsErr } = await api.get<PolicyReview[]>(
      `/policies/${policy.id}/reviews`,
      { signal }
    );
    if (signal?.aborted) return;

    if (reviewsErr || !reviews) {
      setError(reviewsErr ?? 'Failed to load reviews');
      setLoading(false);
      return;
    }

    const active = reviews.find(
      (r) => r.status === 'pending' || r.status === 'in_progress'
    );

    setActiveReview(active ?? null);

    if (!active) {
      setComments([]);
      setLoading(false);
      return;
    }

    const { data: allComments, error: commentsErr } = await api.get<ReviewComment[]>(
      `/reviews/${active.id}/comments`,
      { signal }
    );
    if (signal?.aborted) return;

    if (commentsErr || !allComments) {
      setError(commentsErr ?? 'Failed to load comments');
      setLoading(false);
      return;
    }

    const docComments = allComments.filter(
      (c) => c.document_id === documentId || c.document_id === null
    );

    setComments(docComments);
    setLoading(false);
  }, [policy, policyLoading, policyError, documentId]);

  useEffect(() => {
    const controller = new AbortController();
    fetchReviewData(controller.signal);
    return () => { controller.abort(); };
  }, [fetchReviewData]);

  if (loading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Loading review comments...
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
        Link this document to a policy to see review comments.
      </div>
    );
  }

  if (!activeReview) {
    return (
      <div className="p-4 space-y-2">
        <p className="text-sm text-muted-foreground">No active review.</p>
        <p className="text-xs text-muted-foreground">
          Submit this policy for review to enable comments.
        </p>
      </div>
    );
  }

  const unresolvedCount = comments.filter((c) => !c.is_resolved).length;

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Review Comments
        </h4>
        <div className="flex gap-1.5">
          {unresolvedCount > 0 && (
            <Badge className="text-xs bg-warning-subtle-bg text-warning-subtle-text">
              {unresolvedCount} open
            </Badge>
          )}
          <Badge variant="outline" className="text-xs">
            {comments.length} total
          </Badge>
        </div>
      </div>

      {activeReview.reviewer && (
        <p className="text-xs text-muted-foreground">
          Reviewer: {activeReview.reviewer.display_name}
        </p>
      )}

      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No comments yet.</p>
      ) : (
        <div className="space-y-2">
          {comments.map((comment) => (
            <Card key={comment.id}>
              <CardHeader className="py-2 px-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xs font-medium">
                    {comment.author?.display_name ?? 'Unknown'}
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    {comment.is_resolved ? (
                      <Badge className="text-xs bg-success-subtle-bg text-success-subtle-text">
                        Resolved
                      </Badge>
                    ) : (
                      <Badge className="text-xs bg-warning-subtle-bg text-warning-subtle-text">
                        Open
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 pb-2 pt-0">
                <p className="text-xs text-foreground whitespace-pre-wrap">
                  {comment.content}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(comment.created_at).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

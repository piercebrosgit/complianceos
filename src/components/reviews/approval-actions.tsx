'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

const STATUS_BADGE_COLORS: Record<string, string> = {
  approved: 'bg-success-subtle-bg text-success-subtle-text',
  changes_requested: 'bg-warning-subtle-bg text-warning-subtle-text',
  rejected: 'bg-destructive/10 text-destructive',
};

interface ApprovalActionsProps {
  reviewId: string;
  currentStatus: string;
  onStatusChange?: () => void;
}

export function ApprovalActions({
  reviewId,
  currentStatus,
  onStatusChange,
}: ApprovalActionsProps) {
  const [dialogType, setDialogType] = useState<'approve' | 'changes' | null>(null);
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleStatusUpdate(status: string, reviewSummary?: string) {
    setSubmitting(true);
    const { error } = await api.patch<PolicyReview>(`/reviews/${reviewId}`, {
      status,
      ...(reviewSummary ? { summary: reviewSummary } : {}),
    });
    setSubmitting(false);

    if (error) {
      toast.error(error);
      return;
    }

    toast.success(`Review ${status.replace('_', ' ')} successfully.`);
    setDialogType(null);
    setSummary('');
    onStatusChange?.();
  }

  // Terminal statuses show a badge only
  if (['approved', 'changes_requested', 'rejected'].includes(currentStatus)) {
    return (
      <Badge
        className={STATUS_BADGE_COLORS[currentStatus]}
        variant="secondary"
      >
        {currentStatus === 'approved' && <CheckCircle className="h-3 w-3 mr-1" />}
        {currentStatus === 'changes_requested' && <XCircle className="h-3 w-3 mr-1" />}
        {currentStatus.replace('_', ' ')}
      </Badge>
    );
  }

  return (
    <>
      {currentStatus === 'pending' && (
        <Button
          size="sm"
          onClick={() => handleStatusUpdate('in_progress')}
          disabled={submitting}
        >
          <Play className="h-4 w-4 mr-1" />
          Start Review
        </Button>
      )}

      {currentStatus === 'in_progress' && (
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
              onClick={() => handleStatusUpdate('approved', summary || undefined)}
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
              onClick={() => handleStatusUpdate('changes_requested', summary || undefined)}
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

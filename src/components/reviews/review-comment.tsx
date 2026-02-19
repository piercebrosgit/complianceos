'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { CheckCircle } from 'lucide-react';
import type { ReviewComment as ReviewCommentType } from '@/types/policy';

function getInitials(name?: string) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatTimestamp(iso: string) {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface ReviewCommentProps {
  comment: ReviewCommentType;
  onResolve?: (commentId: string) => void;
}

export function ReviewComment({ comment, onResolve }: ReviewCommentProps) {
  return (
    <div className="flex gap-3 py-3">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className="text-xs">
          {getInitials(comment.author?.display_name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">
              {comment.author?.display_name ?? 'Unknown'}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatTimestamp(comment.created_at)}
            </span>
          </div>
          {comment.is_resolved ? (
            <Badge className="bg-success-subtle-bg text-success-subtle-text" variant="secondary">
              <CheckCircle className="h-3 w-3 mr-1" />
              Resolved
            </Badge>
          ) : onResolve ? (
            <Button
              size="xs"
              variant="ghost"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => onResolve(comment.id)}
            >
              Resolve
            </Button>
          ) : null}
        </div>
        <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
        {comment.section_id && (
          <p className="text-xs text-muted-foreground">
            Section: {comment.section_id}
          </p>
        )}
      </div>
    </div>
  );
}

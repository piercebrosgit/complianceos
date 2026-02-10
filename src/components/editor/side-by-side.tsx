'use client';

import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SideBySideProps {
  originalHtml: string;
  suggestedHtml: string;
  onAccept: () => void;
  onReject: () => void;
}

export function SideBySide({
  originalHtml,
  suggestedHtml,
  onAccept,
  onReject,
}: SideBySideProps) {
  return (
    <div className="rounded-lg border bg-background">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <h3 className="text-sm font-semibold">Review Changes</h3>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onReject}
            className="min-h-[36px]"
          >
            <X className="h-4 w-4 mr-1" />
            Reject
          </Button>
          <Button size="sm" onClick={onAccept} className="min-h-[36px]">
            <Check className="h-4 w-4 mr-1" />
            Accept
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 divide-x">
        <div className="p-4">
          <div className="mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Original
          </div>
          <div
            className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground"
            dangerouslySetInnerHTML={{ __html: originalHtml }}
          />
        </div>
        <div className="p-4">
          <div className="mb-2 text-xs font-medium text-blue-600 uppercase tracking-wide">
            Suggested
          </div>
          <div
            className="prose prose-sm dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: suggestedHtml }}
          />
        </div>
      </div>
    </div>
  );
}

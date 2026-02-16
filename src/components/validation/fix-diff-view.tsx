'use client';

import { useState } from 'react';
import { Check as CheckIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { computeWordDiff } from '@/lib/utils/text-diff';

interface FixDiffViewProps {
  original: string;
  suggested: string;
  onAccept: (finalText: string) => void;
  onReject: () => void;
}

export function FixDiffView({ original, suggested, onAccept, onReject }: FixDiffViewProps) {
  const [editedText, setEditedText] = useState(suggested);
  const [isEditing, setIsEditing] = useState(false);

  const diff = computeWordDiff(original, editedText);

  return (
    <div className="rounded-md border bg-muted/30 text-[11px] space-y-2 p-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-xs">AI Fix Preview</span>
        <div className="flex gap-1">
          <Button
            size="sm"
            className="h-6 text-[10px] px-2"
            onClick={() => onAccept(editedText)}
          >
            <CheckIcon className="h-3 w-3 mr-1" />
            Accept
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-6 text-[10px] px-2"
            onClick={onReject}
          >
            <X className="h-3 w-3 mr-1" />
            Reject
          </Button>
        </div>
      </div>

      {/* Inline diff view */}
      <div className="rounded bg-background p-2 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
        {diff.map((seg, i) => {
          if (seg.type === 'removed') {
            return (
              <span key={i} className="bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 line-through">
                {seg.text}
              </span>
            );
          }
          if (seg.type === 'added') {
            return (
              <span key={i} className="bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                {seg.text}
              </span>
            );
          }
          return <span key={i}>{seg.text}</span>;
        })}
      </div>

      {/* Editable textarea toggle */}
      {!isEditing ? (
        <button
          className="text-[10px] text-muted-foreground hover:text-foreground underline"
          onClick={() => setIsEditing(true)}
        >
          Edit suggestion
        </button>
      ) : (
        <textarea
          className="w-full rounded border bg-background p-1.5 text-[11px] min-h-[80px] resize-y focus:outline-none focus:ring-1 focus:ring-ring"
          value={editedText}
          onChange={(e) => setEditedText(e.target.value)}
        />
      )}
    </div>
  );
}

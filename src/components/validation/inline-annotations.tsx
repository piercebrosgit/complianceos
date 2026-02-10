'use client';

import { useState } from 'react';
import { AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Annotation {
  id: string;
  type: 'error' | 'warning' | 'info';
  checkName: string;
  message: string;
  suggestion?: string;
  startOffset: number;
  endOffset: number;
}

interface InlineAnnotationsProps {
  annotations: Annotation[];
  onDismiss?: (id: string) => void;
  onApplySuggestion?: (id: string) => void;
}

export function InlineAnnotations({
  annotations,
  onDismiss,
  onApplySuggestion,
}: InlineAnnotationsProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visible = annotations.filter((a) => !dismissed.has(a.id));

  function handleDismiss(id: string) {
    setDismissed((prev) => new Set(prev).add(id));
    onDismiss?.(id);
  }

  if (visible.length === 0) return null;

  return (
    <div className="space-y-2 mt-2">
      {visible.map((annotation) => (
        <AnnotationCard
          key={annotation.id}
          annotation={annotation}
          onDismiss={() => handleDismiss(annotation.id)}
          onApplySuggestion={
            onApplySuggestion
              ? () => onApplySuggestion(annotation.id)
              : undefined
          }
        />
      ))}
    </div>
  );
}

function AnnotationCard({
  annotation,
  onDismiss,
  onApplySuggestion,
}: {
  annotation: Annotation;
  onDismiss: () => void;
  onApplySuggestion?: () => void;
}) {
  const icons = {
    error: <XCircle className="h-4 w-4 text-destructive" />,
    warning: <AlertTriangle className="h-4 w-4 text-yellow-600" />,
    info: <Info className="h-4 w-4 text-blue-600" />,
  };

  const borderColors = {
    error: 'border-l-destructive',
    warning: 'border-l-yellow-600',
    info: 'border-l-blue-600',
  };

  return (
    <div
      className={`flex items-start gap-2 rounded-md border border-l-4 ${borderColors[annotation.type]} p-3 text-sm`}
    >
      {icons[annotation.type]}
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {annotation.checkName}
          </Badge>
        </div>
        <p className="text-muted-foreground">{annotation.message}</p>
        {annotation.suggestion && (
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs italic text-muted-foreground">
              Suggestion: {annotation.suggestion}
            </p>
            {onApplySuggestion && (
              <Button variant="ghost" size="sm" onClick={onApplySuggestion} className="h-6 text-xs">
                Apply
              </Button>
            )}
          </div>
        )}
      </div>
      <button onClick={onDismiss} className="text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

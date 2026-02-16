'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { InlineAnnotations } from '@/components/validation/inline-annotations';
import type { ValidationCheck } from '@/types/generation';

interface SectionCardProps {
  sectionId: string;
  title: string;
  content: string;
  depth: number;
  checks: ValidationCheck[];
}

export function SectionCard({
  sectionId,
  title,
  content,
  depth,
  checks,
}: SectionCardProps) {
  const failedChecks = checks.filter((c) => !c.passed);
  const errorCount = failedChecks.filter((c) => c.severity === 'error').length;
  const warningCount = failedChecks.filter((c) => c.severity === 'warning').length;

  // Convert ValidationChecks to InlineAnnotations format
  const annotations = failedChecks.map((check, idx) => ({
    id: `${sectionId}-${check.name}-${idx}`,
    type: check.severity as 'error' | 'warning' | 'info',
    checkName: check.name,
    message: check.message,
    suggestion: extractSuggestion(check),
    startOffset: 0,
    endOffset: 0,
  }));

  return (
    <Card id={`section-${sectionId}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle
            className={`text-${headingSize(depth)} font-semibold`}
          >
            {title}
          </CardTitle>
          <div className="flex gap-1">
            {errorCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {errorCount} error{errorCount !== 1 ? 's' : ''}
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="outline" className="text-xs border-yellow-600 text-yellow-600">
                {warningCount} warning{warningCount !== 1 ? 's' : ''}
              </Badge>
            )}
            {failedChecks.length === 0 && checks.length > 0 && (
              <Badge variant="outline" className="text-xs border-green-600 text-green-600">
                Passed
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="prose prose-sm max-w-none dark:prose-invert">
          <pre className="whitespace-pre-wrap font-sans text-sm text-muted-foreground leading-relaxed">
            {content || '(empty section)'}
          </pre>
        </div>
        {annotations.length > 0 && (
          <InlineAnnotations annotations={annotations} />
        )}
      </CardContent>
    </Card>
  );
}

function headingSize(depth: number): string {
  if (depth === 0) return 'lg';
  if (depth === 1) return 'base';
  return 'sm';
}

function extractSuggestion(check: ValidationCheck): string | undefined {
  const details = check.details as Record<string, unknown> | undefined;
  if (!details) return undefined;

  // Continuity / tone checks have issues with suggestions
  if (details.issues && Array.isArray(details.issues)) {
    const suggestions = (details.issues as Array<{ suggestion?: string }>)
      .map((i) => i.suggestion)
      .filter(Boolean);
    if (suggestions.length > 0) return suggestions.join('; ');
  }

  return undefined;
}

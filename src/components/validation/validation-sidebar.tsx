'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ValidationCheck, ContinuityIssue } from '@/types/generation';

interface ValidationSidebarProps {
  checks: ValidationCheck[];
  continuityIssues: ContinuityIssue[];
  onFixSuggestion?: (issue: ContinuityIssue) => void;
}

export function ValidationSidebar({
  checks,
  continuityIssues,
  onFixSuggestion,
}: ValidationSidebarProps) {
  const [expandedChecks, setExpandedChecks] = useState<Set<string>>(new Set());

  const errorCount = checks.filter((c) => !c.passed && c.severity === 'error').length;
  const warningCount = checks.filter((c) => !c.passed && c.severity === 'warning').length;
  const allPassed = errorCount === 0 && warningCount === 0 && continuityIssues.length === 0;

  function toggleCheck(name: string) {
    setExpandedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function getIcon(passed: boolean, severity: string) {
    if (passed) return <CheckCircle className="h-4 w-4 text-green-600" />;
    if (severity === 'error') return <XCircle className="h-4 w-4 text-destructive" />;
    if (severity === 'warning') return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
    return <Info className="h-4 w-4 text-blue-600" />;
  }

  return (
    <div className="w-80 border-l bg-background">
      <div className="border-b p-4">
        <h3 className="font-semibold">Validation Results</h3>
        <div className="mt-2 flex gap-2">
          {allPassed ? (
            <Badge variant="outline" className="border-green-600 text-green-600">
              All checks passed
            </Badge>
          ) : (
            <>
              {errorCount > 0 && (
                <Badge variant="destructive">
                  {errorCount} error{errorCount !== 1 ? 's' : ''}
                </Badge>
              )}
              {warningCount > 0 && (
                <Badge variant="outline" className="border-yellow-600 text-yellow-600">
                  {warningCount} warning{warningCount !== 1 ? 's' : ''}
                </Badge>
              )}
            </>
          )}
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-180px)]">
        <div className="p-4 space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground mb-2">
            Deterministic Checks
          </h4>
          {checks.map((check) => (
            <div key={check.name} className="rounded-md border">
              <button
                className="flex w-full items-center gap-2 p-3 text-left text-sm hover:bg-muted/50"
                onClick={() => toggleCheck(check.name)}
              >
                {getIcon(check.passed, check.severity)}
                <span className="flex-1 font-medium capitalize">
                  {check.name.replace(/_/g, ' ')}
                </span>
                {expandedChecks.has(check.name) ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
              {expandedChecks.has(check.name) && (
                <div className="border-t px-3 py-2 text-xs text-muted-foreground">
                  {check.message}
                </div>
              )}
            </div>
          ))}

          {continuityIssues.length > 0 && (
            <>
              <h4 className="text-sm font-medium text-muted-foreground mt-4 mb-2">
                Continuity Issues
              </h4>
              {continuityIssues.map((issue, i) => (
                <div key={i} className="rounded-md border p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    {issue.severity === 'error' ? (
                      <XCircle className="h-4 w-4 text-destructive mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium capitalize">
                        {issue.type.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {issue.description}
                      </p>
                    </div>
                  </div>
                  {issue.suggestion && onFixSuggestion && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => onFixSuggestion(issue)}
                    >
                      Apply fix: {issue.suggestion}
                    </Button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

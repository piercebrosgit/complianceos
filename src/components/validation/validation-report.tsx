'use client';

import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { ValidationResult, RegenOp } from '@/types/generation';

interface ValidationReportProps {
  sectionResults: Array<{
    sectionId: string;
    sectionTitle: string;
    result: ValidationResult;
  }>;
  fixPlan?: { fixes: RegenOp[]; summary: string };
  onApplyFix?: (fix: RegenOp) => void;
  onRegenerateSection?: (sectionId: string) => void;
}

export function ValidationReport({
  sectionResults,
  fixPlan,
  onApplyFix,
  onRegenerateSection,
}: ValidationReportProps) {
  const totalSections = sectionResults.length;
  const passedSections = sectionResults.filter((r) => r.result.passed).length;
  const passRate = totalSections > 0 ? (passedSections / totalSections) * 100 : 0;

  const allErrors = sectionResults.flatMap((r) =>
    r.result.checks
      .filter((c) => !c.passed && c.severity === 'error')
      .map((c) => ({ section: r.sectionTitle, check: c }))
  );

  const allWarnings = sectionResults.flatMap((r) =>
    r.result.checks
      .filter((c) => !c.passed && c.severity === 'warning')
      .map((c) => ({ section: r.sectionTitle, check: c }))
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Validation Report
          </CardTitle>
          <CardDescription>
            {passedSections} of {totalSections} sections passed all checks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Pass rate</span>
              <span>{Math.round(passRate)}%</span>
            </div>
            <Progress value={passRate} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border p-3 text-center">
              <CheckCircle className="h-5 w-5 text-green-600 mx-auto mb-1" />
              <p className="text-2xl font-bold">{passedSections}</p>
              <p className="text-xs text-muted-foreground">Passed</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <XCircle className="h-5 w-5 text-destructive mx-auto mb-1" />
              <p className="text-2xl font-bold">{allErrors.length}</p>
              <p className="text-xs text-muted-foreground">Errors</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mx-auto mb-1" />
              <p className="text-2xl font-bold">{allWarnings.length}</p>
              <p className="text-xs text-muted-foreground">Warnings</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {allErrors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <XCircle className="h-5 w-5" />
              Errors ({allErrors.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {allErrors.map((e, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/5 p-3"
                >
                  <XCircle className="h-4 w-4 text-destructive mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{e.section}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.check.name}: {e.check.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {fixPlan && fixPlan.fixes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Suggested Fixes
            </CardTitle>
            <CardDescription>{fixPlan.summary}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {fixPlan.fixes.map((fix, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 rounded-md border p-3"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          fix.priority === 'high' ? 'destructive' : 'outline'
                        }
                      >
                        {fix.priority}
                      </Badge>
                      <span className="text-sm font-medium">{fix.reason}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {fix.instruction}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {onApplyFix && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onApplyFix(fix)}
                      >
                        Apply
                      </Button>
                    )}
                    {onRegenerateSection && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onRegenerateSection(fix.sectionId)}
                      >
                        Regenerate
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Per-Section Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sectionResults.map((sr) => (
              <div
                key={sr.sectionId}
                className="flex items-center gap-3 rounded-md border p-3"
              >
                {sr.result.passed ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive" />
                )}
                <span className="flex-1 text-sm font-medium">
                  {sr.sectionTitle}
                </span>
                <div className="flex gap-1">
                  {sr.result.checks
                    .filter((c) => !c.passed)
                    .map((c) => (
                      <Badge
                        key={c.name}
                        variant={c.severity === 'error' ? 'destructive' : 'outline'}
                        className="text-xs"
                      >
                        {c.name}
                      </Badge>
                    ))}
                  {sr.result.continuityResult?.issues.map((iss, j) => (
                    <Badge key={j} variant="outline" className="text-xs border-yellow-600 text-yellow-600">
                      {iss.type}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

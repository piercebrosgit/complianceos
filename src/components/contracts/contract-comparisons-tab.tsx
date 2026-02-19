'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, CheckCircle, ShieldAlert, Lightbulb } from 'lucide-react';
import type { ContractComparison } from '@/types/contract';

interface Finding {
  area: string;
  finding: string;
  severity: string;
}

interface NonCompliantClause {
  clause_type: string;
  issue: string;
  recommendation: string;
}

interface Recommendation {
  priority: string;
  action: string;
  rationale: string;
}

function riskScoreColor(score: number | null): string {
  if (score === null) return 'text-muted-foreground';
  if (score >= 70) return 'text-destructive';
  if (score >= 40) return 'text-warning-subtle-text';
  return 'text-success-subtle-text';
}

function riskScoreLabel(score: number | null): string {
  if (score === null) return 'N/A';
  if (score >= 70) return 'High Risk';
  if (score >= 40) return 'Medium Risk';
  return 'Low Risk';
}

function severityColor(sev: string): string {
  switch (sev) {
    case 'critical':
      return 'bg-destructive text-destructive-foreground';
    case 'high':
      return 'bg-warning-subtle-bg text-warning-subtle-text';
    case 'medium':
      return 'bg-brand-subtle-bg text-brand-subtle-text';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

export function ContractComparisonsTab({
  comparisons,
}: {
  comparisons: ContractComparison[];
}) {
  if (comparisons.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-lg font-medium text-muted-foreground">
          No comparisons yet
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          Use the &quot;Compare&quot; button to analyze compliance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {comparisons.map((comp) => {
        const findings = (comp.findings ?? []) as unknown as Finding[];
        const nonCompliant = (comp.non_compliant_clauses ?? []) as unknown as NonCompliantClause[];
        const recs = (comp.recommendations ?? []) as unknown as Recommendation[];

        return (
          <Card key={comp.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">
                  Compared against: {comp.compared_against_type}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-2xl font-bold ${riskScoreColor(comp.risk_score)}`}
                  >
                    {comp.risk_score !== null ? comp.risk_score : '—'}
                  </span>
                  <Badge variant="secondary" className="text-xs">
                    {riskScoreLabel(comp.risk_score)}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {new Date(comp.created_at).toLocaleDateString()}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Findings */}
              {findings.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Findings ({findings.length})
                  </h4>
                  <div className="space-y-1.5">
                    {findings.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-sm rounded-md border p-2"
                      >
                        <Badge
                          className={severityColor(f.severity)}
                          variant="secondary"
                        >
                          {f.severity}
                        </Badge>
                        <div>
                          <span className="font-medium">{f.area}:</span>{' '}
                          {f.finding}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Non-Compliant Clauses */}
              {nonCompliant.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Non-Compliant Clauses ({nonCompliant.length})
                  </h4>
                  <div className="space-y-1.5">
                    {nonCompliant.map((nc, i) => (
                      <div key={i} className="rounded-md border p-2 text-sm space-y-1">
                        <span className="font-medium capitalize">
                          {nc.clause_type.replace(/_/g, ' ')}
                        </span>
                        <p className="text-muted-foreground">{nc.issue}</p>
                        <p className="text-xs text-brand-subtle-text">
                          {nc.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {recs.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Recommendations ({recs.length})
                  </h4>
                  <div className="space-y-1.5">
                    {recs.map((r, i) => (
                      <div key={i} className="rounded-md border p-2 text-sm space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            className={severityColor(r.priority)}
                            variant="secondary"
                          >
                            {r.priority}
                          </Badge>
                          <span className="font-medium">{r.action}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {r.rationale}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

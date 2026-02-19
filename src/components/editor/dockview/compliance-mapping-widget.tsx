'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import { COMPLIANCE_FRAMEWORKS } from '@/lib/constants/compliance-frameworks';
import { usePolicyForDocument } from '@/lib/hooks/use-policy-for-document';

interface ComplianceMappingWidgetProps {
  documentId: string;
}

export function ComplianceMappingWidget({ documentId }: ComplianceMappingWidgetProps) {
  const { policy, loading, error } = usePolicyForDocument(documentId);

  if (loading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Loading compliance mappings...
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
        Link this document to a policy to see compliance mappings.
      </div>
    );
  }

  const frameworks = policy.compliance_frameworks ?? [];

  if (frameworks.length === 0) {
    return (
      <div className="p-4 space-y-2">
        <p className="text-sm font-medium">{policy.title}</p>
        <p className="text-sm text-muted-foreground">
          No compliance frameworks assigned to this policy.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Compliance Frameworks
        </h4>
        <Badge variant="outline" className="text-xs">
          {frameworks.length} framework{frameworks.length !== 1 ? 's' : ''}
        </Badge>
      </div>

      <ControlMappingSummary policyId={policy.id} />

      <div className="space-y-2">
        {frameworks.map((fwId) => {
          const fw = COMPLIANCE_FRAMEWORKS.find((f) => f.id === fwId);
          return (
            <Card key={fwId}>
              <CardHeader className="py-2 px-3">
                <CardTitle className="text-sm">{fw?.label ?? fwId}</CardTitle>
              </CardHeader>
              <CardContent className="px-3 pb-2 pt-0">
                <p className="text-xs text-muted-foreground">
                  {fw?.description ?? 'Unknown framework'}
                </p>
                {fw?.domains && fw.domains.length > 0 && (
                  <div className="flex gap-1 flex-wrap mt-1.5">
                    {fw.domains
                      .filter((d) => d === policy.domain)
                      .map((d) => (
                        <Badge key={d} className="text-xs bg-brand-subtle-bg text-brand-subtle-text">
                          {d}
                        </Badge>
                      ))}
                    {fw.domains
                      .filter((d) => d !== policy.domain)
                      .slice(0, 3)
                      .map((d) => (
                        <Badge key={d} variant="outline" className="text-xs">
                          {d}
                        </Badge>
                      ))}
                    {fw.domains.filter((d) => d !== policy.domain).length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{fw.domains.filter((d) => d !== policy.domain).length - 3} more
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ControlMappingSummary({ policyId }: { policyId: string }) {
  const [summary, setSummary] = useState<{ total: number; score: number } | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get<Array<{ coverage_status: string }>>(
        `/compliance/mappings?policy_id=${policyId}`,
        { signal: controller.signal }
      )
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!data || data.length === 0) {
          setSummary(null);
          return;
        }
        const total = data.length;
        const full = data.filter((m) => m.coverage_status === 'full').length;
        const partial = data.filter((m) => m.coverage_status === 'partial').length;
        const comp = data.filter((m) => m.coverage_status === 'compensating').length;
        const na = data.filter((m) => m.coverage_status === 'not_applicable').length;
        const applicable = total - na;
        const score =
          applicable > 0
            ? Math.round(((full * 1.0 + partial * 0.5 + comp * 0.75) / applicable) * 100)
            : 0;
        setSummary({ total, score });
      });

    return () => { controller.abort(); };
  }, [policyId]);

  if (!summary) return null;

  return (
    <div className="rounded-md border p-2 text-xs">
      <span className="font-medium">{summary.total} controls mapped</span>
      <span className="text-muted-foreground ml-1">({summary.score}% score)</span>
    </div>
  );
}

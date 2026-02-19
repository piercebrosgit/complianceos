'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import type { Contract, ContractClause, RiskLevel } from '@/types/contract';
import { RISK_LEVELS } from '@/types/contract';

const riskColor = (level: RiskLevel) =>
  RISK_LEVELS.find((r) => r.value === level)?.color ?? 'bg-muted text-muted-foreground';

interface ContractClausesWidgetProps {
  documentId: string;
}

export function ContractClausesWidget({ documentId }: ContractClausesWidgetProps) {
  const [contract, setContract] = useState<Contract | null>(null);
  const [clauses, setClauses] = useState<ContractClause[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Find contract linked to this document
    const { data: contracts, error: contractsErr } = await api.get<Contract[]>('/contracts');
    if (contractsErr || !contracts) {
      setError(contractsErr ?? 'Failed to load contracts');
      setLoading(false);
      return;
    }

    const linked = contracts.find((c) => c.document_id === documentId);
    if (!linked) {
      setContract(null);
      setClauses([]);
      setLoading(false);
      return;
    }

    setContract(linked);

    const { data: clauseData } = await api.get<ContractClause[]>(
      `/contracts/${linked.id}/clauses`
    );
    setClauses(clauseData ?? []);
    setLoading(false);
  }, [documentId]);

  useEffect(() => {
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);
      setError(null);

      const { data: contracts, error: contractsErr } = await api.get<Contract[]>(
        '/contracts',
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;

      if (contractsErr || !contracts) {
        setError(contractsErr ?? 'Failed to load contracts');
        setLoading(false);
        return;
      }

      const linked = contracts.find((c) => c.document_id === documentId);
      if (!linked) {
        setContract(null);
        setClauses([]);
        setLoading(false);
        return;
      }

      setContract(linked);

      const { data: clauseData } = await api.get<ContractClause[]>(
        `/contracts/${linked.id}/clauses`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;

      setClauses(clauseData ?? []);
      setLoading(false);
    };

    run();
    return () => { controller.abort(); };
  }, [fetchData, documentId]);

  if (loading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Loading contract clauses...
      </div>
    );
  }

  if (error) {
    return <div className="p-4 text-sm text-destructive">{error}</div>;
  }

  if (!contract) {
    return (
      <div className="p-4 space-y-2">
        <p className="text-sm text-muted-foreground">
          This document is not linked to any contract.
        </p>
        <Link href="/contracts" className="text-sm text-brand hover:underline">
          Go to Contracts
        </Link>
      </div>
    );
  }

  const grouped = clauses.reduce<Record<string, ContractClause[]>>((acc, c) => {
    (acc[c.clause_type] ??= []).push(c);
    return acc;
  }, {});

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm line-clamp-2">{contract.title}</CardTitle>
            <Badge variant="secondary" className="text-xs">
              {contract.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            {clauses.length} clause{clauses.length !== 1 ? 's' : ''} extracted
          </p>
          <Link
            href={`/contracts/${contract.id}`}
            className="block mt-2 text-xs text-brand hover:underline"
          >
            View contract details
          </Link>
        </CardContent>
      </Card>

      {Object.entries(grouped).map(([type, typeClauses]) => (
        <div key={type} className="space-y-1">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {type.replace(/_/g, ' ')}
          </h4>
          {typeClauses.map((clause) => (
            <div
              key={clause.id}
              className="rounded-md border p-2 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge className={riskColor(clause.risk_level)} variant="secondary">
                  {clause.risk_level}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {clause.status.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-xs text-foreground line-clamp-3">
                {clause.original_text}
              </p>
              {clause.proposed_text && (
                <p className="text-xs text-brand italic line-clamp-2">
                  Proposed: {clause.proposed_text}
                </p>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

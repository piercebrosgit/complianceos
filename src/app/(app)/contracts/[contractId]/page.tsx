'use client';

import { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ContractDetailHeader } from '@/components/contracts/contract-detail-header';
import { ContractClausesTab } from '@/components/contracts/contract-clauses-tab';
import { ContractComparisonsTab } from '@/components/contracts/contract-comparisons-tab';
import { api } from '@/lib/utils/api-client';
import type { Contract, ContractClause, ContractComparison } from '@/types/contract';
import { Users, Calendar, DollarSign, FileText } from 'lucide-react';

export default function ContractDetailPage({
  params,
}: {
  params: Promise<{ contractId: string }>;
}) {
  const { contractId } = use(params);
  const [contract, setContract] = useState<Contract | null>(null);
  const [clauses, setClauses] = useState<ContractClause[]>([]);
  const [comparisons, setComparisons] = useState<ContractComparison[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [contractRes, clausesRes, comparisonsRes] = await Promise.all([
      api.get<Contract>(`/contracts/${contractId}`),
      api.get<ContractClause[]>(`/contracts/${contractId}/clauses`),
      api.get<ContractComparison[]>(`/contracts/${contractId}/comparisons`),
    ]);

    if (contractRes.data) setContract(contractRes.data);
    setClauses(clausesRes.data ?? []);
    setComparisons(comparisonsRes.data ?? []);
    setLoading(false);
  }, [contractId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-muted-foreground">Loading contract...</p>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-lg font-medium">Contract not found</p>
        <Link href="/contracts" className="text-sm text-brand hover:underline mt-2">
          Back to contracts
        </Link>
      </div>
    );
  }

  function handleClauseUpdate(clauseId: string, updates: Partial<ContractClause>) {
    setClauses((prev) =>
      prev.map((c) => (c.id === clauseId ? { ...c, ...updates } : c))
    );
  }

  // Redline clauses are just the proposed/counter_proposed ones
  const redlines = clauses.filter(
    (c) => c.status === 'proposed' || c.status === 'counter_proposed'
  );

  return (
    <div className="space-y-6">
      <ContractDetailHeader contract={contract} onRefresh={fetchData} />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="document">Document</TabsTrigger>
          <TabsTrigger value="clauses">
            Clauses
            {clauses.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-xs">
                {clauses.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="comparisons">
            Comparisons
            {comparisons.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-xs">
                {comparisons.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="redlines">
            Redlines
            {redlines.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-xs">
                {redlines.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview">
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {/* Parties */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="h-4 w-4" /> Parties
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {contract.parties.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No parties defined</p>
                ) : (
                  contract.parties.map((party, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="font-medium">{party.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {party.role}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Key Dates */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> Key Dates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Effective Date</span>
                  <span>
                    {contract.effective_date
                      ? new Date(contract.effective_date).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expiration Date</span>
                  <span>
                    {contract.expiration_date
                      ? new Date(contract.expiration_date).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Auto Renew</span>
                  <span>{contract.auto_renew ? 'Yes' : 'No'}</span>
                </div>
                {contract.renewal_notice_days && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Notice Period</span>
                    <span>{contract.renewal_notice_days} days</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Value */}
            {contract.value_amount != null && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <DollarSign className="h-4 w-4" /> Value
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: contract.value_currency || 'USD',
                    }).format(contract.value_amount)}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Linked Document */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" /> Linked Document
                </CardTitle>
              </CardHeader>
              <CardContent>
                {contract.document_id ? (
                  <Link
                    href={`/editor?doc=${contract.document_id}`}
                    className="text-sm text-brand hover:underline"
                  >
                    {contract.documents?.title ?? 'View Document'}
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">No document linked</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Document Tab */}
        <TabsContent value="document">
          {contract.document_id ? (
            <div className="rounded-lg border p-4">
              <p className="text-sm mb-2">
                This contract is linked to a document.
              </p>
              <Link
                href={`/editor?doc=${contract.document_id}`}
                className="text-sm text-brand hover:underline"
              >
                Open in Document Editor
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-lg font-medium text-muted-foreground">
                No document linked
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Link a document to this contract to enable clause extraction and redlining.
              </p>
            </div>
          )}
        </TabsContent>

        {/* Clauses Tab */}
        <TabsContent value="clauses">
          <ContractClausesTab
            contractId={contractId}
            clauses={clauses}
            onUpdate={handleClauseUpdate}
          />
        </TabsContent>

        {/* Comparisons Tab */}
        <TabsContent value="comparisons">
          <ContractComparisonsTab comparisons={comparisons} />
        </TabsContent>

        {/* Redlines Tab */}
        <TabsContent value="redlines">
          {redlines.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-lg font-medium text-muted-foreground">
                No redline suggestions yet
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Use the &quot;Redline&quot; button to generate AI-powered improvement suggestions.
              </p>
            </div>
          ) : (
            <ContractClausesTab
              contractId={contractId}
              clauses={redlines}
              onUpdate={handleClauseUpdate}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Loader2, CheckCircle } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import { CONTRACT_TYPES, type ContractParty } from '@/types/contract';
import { loadWizardData, clearWizardData, CONTRACT_WIZARD_STORAGE_KEY } from '@/lib/utils/wizard-persistence';

interface WizardData {
  contract_type: string;
  title: string;
  parties: ContractParty[];
  document_id: string | null;
  effective_date: string | null;
  expiration_date: string | null;
  auto_renew: boolean;
  renewal_notice_days: number | null;
  renewal_terms: string | null;
  value_amount: number | null;
  value_currency: string;
}

export default function ContractWizardPhase4() {
  const router = useRouter();
  const [data, setData] = useState<WizardData | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const saved = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    setData(Object.keys(saved).length ? (saved as unknown as WizardData) : null);
  }, []);

  async function handleSubmit() {
    if (!data) return;
    setSubmitting(true);

    const payload = {
      contract_type: data.contract_type,
      title: data.title,
      parties: data.parties.filter((p) => p.name.trim()),
      document_id: data.document_id && data.document_id !== 'none' ? data.document_id : null,
      effective_date: data.effective_date,
      expiration_date: data.expiration_date,
      auto_renew: data.auto_renew,
      renewal_notice_days: data.renewal_notice_days,
      renewal_terms: data.renewal_terms,
      value_amount: data.value_amount,
      value_currency: data.value_currency || 'USD',
    };

    const { data: result, error } = await api.post<{ id: string }>('/contracts', payload);
    setSubmitting(false);

    if (error) {
      toast.error('Failed to create contract', { description: error });
      return;
    }

    // Clear wizard data
    clearWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    toast.success('Contract created successfully');
    router.push(`/contracts/${result!.id}`);
  }

  if (!data) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center">
        <p className="text-muted-foreground">No wizard data found.</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => router.push('/contracts/new/phase-1')}
        >
          Start Over
        </Button>
      </div>
    );
  }

  const typeName = CONTRACT_TYPES.find((t) => t.value === data.contract_type)?.label ?? data.contract_type;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-muted-foreground">Step 4 of 4: Review and submit</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Title</span>
              <span className="font-medium">{data.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <Badge variant="outline">{typeName}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Parties</span>
              <span>{data.parties.filter((p) => p.name.trim()).length}</span>
            </div>
            {data.document_id && data.document_id !== 'none' && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Linked Document</span>
                <span className="text-xs">Yes</span>
              </div>
            )}
            {data.effective_date && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Effective Date</span>
                <span>{new Date(data.effective_date).toLocaleDateString()}</span>
              </div>
            )}
            {data.expiration_date && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Expiration Date</span>
                <span>{new Date(data.expiration_date).toLocaleDateString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Auto Renew</span>
              <span>{data.auto_renew ? 'Yes' : 'No'}</span>
            </div>
            {data.value_amount != null && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Value</span>
                <span>
                  {new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: data.value_currency || 'USD',
                  }).format(data.value_amount)}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Parties</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.parties
            .filter((p) => p.name.trim())
            .map((party, i) => (
              <div key={i} className="flex items-center justify-between text-sm border rounded-md p-2">
                <div>
                  <span className="font-medium">{party.name}</span>
                  {party.organization && (
                    <span className="text-muted-foreground ml-1">({party.organization})</span>
                  )}
                </div>
                <Badge variant="outline" className="text-xs">
                  {party.role}
                </Badge>
              </div>
            ))}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => router.push('/contracts/new/phase-3')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button onClick={handleSubmit} disabled={submitting}>
          {submitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle className="mr-2 h-4 w-4" />
          )}
          Create Contract
        </Button>
      </div>
    </div>
  );
}

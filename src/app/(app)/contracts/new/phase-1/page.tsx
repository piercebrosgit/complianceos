'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { CONTRACT_TYPES, type ContractParty } from '@/types/contract';
import { loadWizardData, saveWizardData, CONTRACT_WIZARD_STORAGE_KEY } from '@/lib/utils/wizard-persistence';

export default function ContractWizardPhase1() {
  const router = useRouter();
  const [contractType, setContractType] = useState('');
  const [title, setTitle] = useState('');
  const [parties, setParties] = useState<ContractParty[]>([
    { name: '', role: '', email: '', organization: '' },
  ]);

  // Load existing data
  useEffect(() => {
    const saved = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    if (Object.keys(saved).length) {
      if (saved.contract_type) setContractType(saved.contract_type as string);
      if (saved.title) setTitle(saved.title as string);
      if ((saved.parties as ContractParty[] | undefined)?.length) setParties(saved.parties as ContractParty[]);
    }
  }, []);

  function addParty() {
    setParties([...parties, { name: '', role: '', email: '', organization: '' }]);
  }

  function removeParty(index: number) {
    if (parties.length <= 1) return;
    setParties(parties.filter((_, i) => i !== index));
  }

  function updateParty(index: number, field: keyof ContractParty, value: string) {
    setParties(
      parties.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  }

  function handleNext() {
    const data = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    saveWizardData(CONTRACT_WIZARD_STORAGE_KEY, {
      ...data,
      contract_type: contractType,
      title,
      parties: parties.filter((p) => p.name.trim()),
    });
    router.push('/contracts/new/phase-2');
  }

  const isValid =
    contractType && title.trim() && parties.some((p) => p.name.trim() && p.role.trim());

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-muted-foreground">Step 1 of 4: Type, title, and parties</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contract Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="contract-type">Contract Type</Label>
            <Select value={contractType} onValueChange={setContractType}>
              <SelectTrigger id="contract-type">
                <SelectValue placeholder="Select type..." />
              </SelectTrigger>
              <SelectContent>
                {CONTRACT_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>
                    {ct.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="e.g. SaaS Services Agreement"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Parties</CardTitle>
            <Button variant="outline" size="sm" onClick={addParty}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Party
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {parties.map((party, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-2 rounded-lg border p-3">
              <div className="space-y-1">
                <Label className="text-xs">Name *</Label>
                <Input
                  placeholder="Party name"
                  value={party.name}
                  onChange={(e) => updateParty(i, 'name', e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Role *</Label>
                <Input
                  placeholder="e.g. Buyer, Seller"
                  value={party.role}
                  onChange={(e) => updateParty(i, 'role', e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email</Label>
                <Input
                  type="email"
                  placeholder="contact@example.com"
                  value={party.email ?? ''}
                  onChange={(e) => updateParty(i, 'email', e.target.value)}
                />
              </div>
              <div className="space-y-1 flex gap-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Organization</Label>
                  <Input
                    placeholder="Company name"
                    value={party.organization ?? ''}
                    onChange={(e) => updateParty(i, 'organization', e.target.value)}
                  />
                </div>
                {parties.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-5 shrink-0"
                    onClick={() => removeParty(i)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleNext} disabled={!isValid}>
          Next
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

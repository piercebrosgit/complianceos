'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, FileSignature, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ContractCard } from './contract-card';
import { api } from '@/lib/utils/api-client';
import type { Contract, ContractType } from '@/types/contract';

const TABS: { value: string; label: string; filter?: ContractType }[] = [
  { value: 'all', label: 'All' },
  { value: 'client', label: 'Client', filter: 'client' },
  { value: 'third_party', label: 'Third Party', filter: 'third_party' },
  { value: 'employee', label: 'Employee', filter: 'employee' },
  { value: 'contractor', label: 'Contractor', filter: 'contractor' },
];

export function ContractDashboard() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Contract[]>('/contracts').then(({ data }) => {
      setContracts(data ?? []);
      setLoading(false);
    });
  }, []);

  const activeCount = contracts.filter((c) => c.status === 'active').length;
  const draftCount = contracts.filter((c) => c.status === 'draft').length;
  const expiringCount = contracts.filter((c) => {
    if (!c.expiration_date || !['active', 'renewed'].includes(c.status)) return false;
    const diff = new Date(c.expiration_date).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  }).length;
  const negotiationCount = contracts.filter((c) => c.status === 'negotiation').length;

  const stats = [
    { label: 'Total Contracts', value: contracts.length, icon: FileSignature, color: 'text-brand' },
    { label: 'Active', value: activeCount, icon: CheckCircle, color: 'text-success-subtle-text' },
    { label: 'In Negotiation', value: negotiationCount, icon: Clock, color: 'text-brand-subtle-text' },
    { label: 'Expiring Soon', value: expiringCount, icon: AlertTriangle, color: 'text-warning-subtle-text' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contracts</h1>
          <p className="text-muted-foreground">
            Manage contracts, track clauses, and run AI-powered analysis.
          </p>
        </div>
        <Button asChild>
          <Link href="/contracts/new/phase-1">
            <Plus className="mr-2 h-4 w-4" />
            New Contract
          </Link>
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center gap-4 pt-6">
                <Icon className={`h-8 w-8 ${stat.color}`} />
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Tabs + grid */}
      <Tabs defaultValue="all">
        <TabsList>
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map((tab) => {
          const filtered = tab.filter
            ? contracts.filter((c) => c.contract_type === tab.filter)
            : contracts;

          return (
            <TabsContent key={tab.value} value={tab.value}>
              {loading ? (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Loading contracts...
                </p>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <FileSignature className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-lg font-medium text-muted-foreground">
                    No contracts yet
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 mb-4">
                    Create your first contract to get started.
                  </p>
                  <Button asChild variant="outline">
                    <Link href="/contracts/new/phase-1">
                      <Plus className="mr-2 h-4 w-4" />
                      New Contract
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((contract) => (
                    <ContractCard key={contract.id} contract={contract} />
                  ))}
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}

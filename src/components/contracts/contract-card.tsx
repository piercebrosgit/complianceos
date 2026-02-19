'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Calendar, DollarSign, Users } from 'lucide-react';
import type { Contract, ContractStatus, ContractType } from '@/types/contract';

const STATUS_VARIANT: Record<ContractStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  negotiation: 'bg-brand-subtle-bg text-brand-subtle-text',
  pending_signature: 'bg-warning-subtle-bg text-warning-subtle-text',
  active: 'bg-success-subtle-bg text-success-subtle-text',
  expired: 'bg-destructive/10 text-destructive',
  terminated: 'bg-muted text-muted-foreground',
  renewed: 'bg-success-subtle-bg text-success-subtle-text',
};

const TYPE_LABEL: Record<ContractType, string> = {
  client: 'Client',
  third_party: 'Third Party',
  employee: 'Employment',
  contractor: 'Contractor',
  nda: 'NDA',
  sla: 'SLA',
  dpa: 'DPA',
  other: 'Other',
};

function isExpiringSoon(date: string | null): boolean {
  if (!date) return false;
  const diff = new Date(date).getTime() - Date.now();
  return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
}

export function ContractCard({ contract }: { contract: Contract }) {
  const expiring = isExpiringSoon(contract.expiration_date);

  return (
    <Link href={`/contracts/${contract.id}`}>
      <Card className="hover:bg-accent/50 transition-colors cursor-pointer h-full">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm font-medium line-clamp-2">
              {contract.title}
            </CardTitle>
            <Badge className={STATUS_VARIANT[contract.status]} variant="secondary">
              {contract.status.replace(/_/g, ' ')}
            </Badge>
          </div>
          <Badge variant="outline" className="text-xs w-fit">
            {TYPE_LABEL[contract.contract_type]}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {expiring && (
            <div className="flex items-center gap-1.5 text-xs text-warning-subtle-text">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Expiring soon</span>
            </div>
          )}

          {contract.parties && contract.parties.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {contract.parties.map((p) => p.name).join(', ')}
              </span>
            </div>
          )}

          {contract.expiration_date && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>Expires {new Date(contract.expiration_date).toLocaleDateString()}</span>
            </div>
          )}

          {contract.value_amount != null && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <DollarSign className="h-3.5 w-3.5 shrink-0" />
              <span>
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: contract.value_currency || 'USD',
                  maximumFractionDigits: 0,
                }).format(contract.value_amount)}
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Scissors, Scale, FileSearch, Pencil, Loader2 } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import type { Contract, ContractStatus } from '@/types/contract';

const STATUS_VARIANT: Record<ContractStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  negotiation: 'bg-brand-subtle-bg text-brand-subtle-text',
  pending_signature: 'bg-warning-subtle-bg text-warning-subtle-text',
  active: 'bg-success-subtle-bg text-success-subtle-text',
  expired: 'bg-destructive/10 text-destructive',
  terminated: 'bg-muted text-muted-foreground',
  renewed: 'bg-success-subtle-bg text-success-subtle-text',
};

interface ContractDetailHeaderProps {
  contract: Contract;
  onRefresh: () => void;
}

export function ContractDetailHeader({ contract, onRefresh }: ContractDetailHeaderProps) {
  const [extracting, setExtracting] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [redlining, setRedlining] = useState(false);

  async function handleExtract() {
    setExtracting(true);
    const { error } = await api.post(`/contracts/${contract.id}/extract-clauses`);
    setExtracting(false);
    if (error) {
      toast.error('Failed to start clause extraction', { description: error });
    } else {
      toast.success('Clause extraction started', {
        description: 'You will be notified when complete.',
      });
    }
  }

  async function handleCompare() {
    setComparing(true);
    const { error } = await api.post(`/contracts/${contract.id}/compare`, {
      compared_against_type: 'standard',
      context: 'General legal compliance standards',
    });
    setComparing(false);
    if (error) {
      toast.error('Failed to start comparison', { description: error });
    } else {
      toast.success('Contract comparison started', {
        description: 'You will be notified when complete.',
      });
    }
  }

  async function handleRedline() {
    setRedlining(true);
    const { error } = await api.post(`/contracts/${contract.id}/redline`);
    setRedlining(false);
    if (error) {
      toast.error('Failed to start redline analysis', { description: error });
    } else {
      toast.success('Redline analysis started', {
        description: 'AI will propose clause improvements.',
      });
      // Trigger refresh after a short delay for UX
      setTimeout(onRefresh, 2000);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{contract.title}</h1>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className={STATUS_VARIANT[contract.status]} variant="secondary">
              {contract.status.replace(/_/g, ' ')}
            </Badge>
            <Badge variant="outline">{contract.contract_type.replace(/_/g, ' ')}</Badge>
            {contract.department?.name && (
              <Badge variant="outline">{contract.department.name}</Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExtract}
            disabled={extracting}
          >
            {extracting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileSearch className="mr-2 h-4 w-4" />
            )}
            Extract Clauses
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCompare}
            disabled={comparing}
          >
            {comparing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Scale className="mr-2 h-4 w-4" />
            )}
            Compare
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRedline}
            disabled={redlining}
          >
            {redlining ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Scissors className="mr-2 h-4 w-4" />
            )}
            Redline
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`/contracts/${contract.id}`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

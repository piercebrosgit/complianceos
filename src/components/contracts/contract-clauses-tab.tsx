'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Check, X, MessageSquare, ChevronDown } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import type { ContractClause, RiskLevel } from '@/types/contract';
import { RISK_LEVELS } from '@/types/contract';

const riskColor = (level: RiskLevel) =>
  RISK_LEVELS.find((r) => r.value === level)?.color ?? 'bg-muted text-muted-foreground';

interface ContractClausesTabProps {
  contractId: string;
  clauses: ContractClause[];
  onUpdate: (clauseId: string, updates: Partial<ContractClause>) => void;
}

function ClauseItem({
  clause,
  contractId,
  onUpdate,
}: {
  clause: ContractClause;
  contractId: string;
  onUpdate: (clauseId: string, updates: Partial<ContractClause>) => void;
}) {
  const [counterText, setCounterText] = useState('');
  const [showCounter, setShowCounter] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleAction(status: 'accepted' | 'rejected' | 'counter_proposed') {
    setLoading(true);
    const body: Record<string, unknown> = { status };
    if (status === 'counter_proposed' && counterText) {
      body.proposed_text = counterText;
    }

    const { data, error } = await api.patch(
      `/contracts/${contractId}/clauses/${clause.id}`,
      body
    );
    setLoading(false);

    if (error) {
      toast.error('Failed to update clause', { description: error });
    } else {
      toast.success(`Clause ${status.replace('_', ' ')}`);
      onUpdate(clause.id, data as Partial<ContractClause>);
      setShowCounter(false);
    }
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge className={riskColor(clause.risk_level)} variant="secondary">
            {clause.risk_level}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {clause.status.replace(/_/g, ' ')}
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          {clause.clause_type.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="text-sm">{clause.original_text}</div>

      {clause.proposed_text && (
        <div className="rounded-md bg-brand-subtle-bg p-3 text-sm">
          <p className="text-xs font-medium text-brand-subtle-text mb-1">
            Proposed Change:
          </p>
          <p>{clause.proposed_text}</p>
        </div>
      )}

      {clause.notes && (
        <p className="text-xs text-muted-foreground italic">{clause.notes}</p>
      )}

      {/* Action buttons for proposed clauses */}
      {(clause.status === 'proposed' || clause.status === 'counter_proposed') && (
        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleAction('accepted')}
            disabled={loading}
          >
            <Check className="mr-1.5 h-3.5 w-3.5" />
            Accept
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleAction('rejected')}
            disabled={loading}
          >
            <X className="mr-1.5 h-3.5 w-3.5" />
            Reject
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCounter(!showCounter)}
            disabled={loading}
          >
            <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
            Counter
          </Button>
        </div>
      )}

      {showCounter && (
        <div className="space-y-2">
          <Textarea
            placeholder="Propose alternative text..."
            value={counterText}
            onChange={(e) => setCounterText(e.target.value)}
            rows={3}
          />
          <Button
            size="sm"
            onClick={() => handleAction('counter_proposed')}
            disabled={loading || !counterText.trim()}
          >
            Submit Counter Proposal
          </Button>
        </div>
      )}
    </div>
  );
}

export function ContractClausesTab({
  contractId,
  clauses,
  onUpdate,
}: ContractClausesTabProps) {
  // Group clauses by type
  const grouped = clauses.reduce<Record<string, ContractClause[]>>((acc, c) => {
    (acc[c.clause_type] ??= []).push(c);
    return acc;
  }, {});

  if (clauses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-lg font-medium text-muted-foreground">
          No clauses extracted yet
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          Use the &quot;Extract Clauses&quot; button to analyze this contract.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {clauses.length} clause{clauses.length !== 1 ? 's' : ''} extracted
        </p>
      </div>

      {Object.entries(grouped).map(([type, typeClauses]) => (
        <div key={type} className="space-y-2">
          <div className="flex items-center gap-2 py-2 px-2">
            <ChevronDown className="h-4 w-4" />
            <h3 className="text-sm font-semibold capitalize">
              {type.replace(/_/g, ' ')}
            </h3>
            <Badge variant="secondary" className="text-xs ml-auto">
              {typeClauses.length}
            </Badge>
          </div>
          <div className="space-y-2 ml-6">
            {typeClauses.map((clause) => (
              <ClauseItem
                key={clause.id}
                clause={clause}
                contractId={contractId}
                onUpdate={onUpdate}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

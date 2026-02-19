'use client';

import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/lib/utils/api-client';
import { cn } from '@/lib/utils';
import {
  getRiskLevel,
  getRiskLevelColor,
  LIKELIHOOD_LABELS,
  IMPACT_LABELS,
  RISK_CATEGORIES,
  RISK_STATUSES,
  type RiskEntry,
} from '@/types/risk';

interface RiskDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  risk?: RiskEntry | null;
  onSaved?: (risk: RiskEntry) => void;
}

const MITIGATION_STATUSES = ['not_started', 'in_progress', 'completed'] as const;

interface FormState {
  title: string;
  description: string;
  category: string;
  likelihood: number;
  impact: number;
  status: string;
  mitigation_plan: string;
  mitigation_status: string;
  owner_id: string;
  due_date: string;
  review_date: string;
}

function initialForm(risk?: RiskEntry | null): FormState {
  if (risk) {
    return {
      title: risk.title ?? '',
      description: risk.description ?? '',
      category: risk.category ?? RISK_CATEGORIES[0].value,
      likelihood: risk.likelihood ?? 3,
      impact: risk.impact ?? 3,
      status: risk.status ?? 'open',
      mitigation_plan: risk.mitigation_plan ?? '',
      mitigation_status: risk.mitigation_status ?? 'not_started',
      owner_id: risk.owner_id ?? '',
      due_date: risk.due_date ?? '',
      review_date: risk.review_date ?? '',
    };
  }
  return {
    title: '',
    description: '',
    category: RISK_CATEGORIES[0].value,
    likelihood: 3,
    impact: 3,
    status: 'open',
    mitigation_plan: '',
    mitigation_status: 'not_started',
    owner_id: '',
    due_date: '',
    review_date: '',
  };
}

export function RiskDetailDialog({ open, onOpenChange, risk, onSaved }: RiskDetailDialogProps) {
  const [form, setForm] = useState<FormState>(initialForm(risk));
  const [saving, setSaving] = useState(false);

  const isCreate = !risk;
  const riskScore = form.likelihood * form.impact;
  const riskLevel = getRiskLevel(riskScore);
  const riskLevelColor = getRiskLevelColor(riskLevel);

  useEffect(() => {
    if (open) {
      setForm(initialForm(risk));
    }
  }, [open, risk]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);

    try {
      const body = {
        ...form,
        risk_score: riskScore,
      };

      if (isCreate) {
        const { data } = await api.post<RiskEntry>('/risks', body);
        if (data) onSaved?.(data);
      } else {
        const { data } = await api.patch<RiskEntry>(`/risks/${risk!.id}`, body);
        if (data) onSaved?.(data);
      }
      onOpenChange(false);
    } catch {
      // Error handling delegated to api-client
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isCreate ? 'Add Risk' : 'Edit Risk'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="risk-title">Title *</Label>
            <Input
              id="risk-title"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Risk title"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="risk-desc">Description</Label>
            <Textarea
              id="risk-desc"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Describe the risk..."
              rows={3}
            />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => update('category', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RISK_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Likelihood & Impact */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Likelihood</Label>
              <Select
                value={String(form.likelihood)}
                onValueChange={(v) => update('likelihood', Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} - {LIKELIHOOD_LABELS[n]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Impact</Label>
              <Select
                value={String(form.impact)}
                onValueChange={(v) => update('impact', Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} - {IMPACT_LABELS[n]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Computed risk score */}
          <div className="flex items-center gap-3 rounded-md border p-3">
            <span className="text-sm font-medium text-muted-foreground">Risk Score:</span>
            <span className="text-lg font-bold">{riskScore}</span>
            <Badge className={cn(riskLevelColor, 'capitalize')}>{riskLevel}</Badge>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => update('status', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RISK_STATUSES.map((st) => (
                  <SelectItem key={st.value} value={st.value}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Mitigation Plan */}
          <div className="space-y-1.5">
            <Label htmlFor="risk-mitigation">Mitigation Plan</Label>
            <Textarea
              id="risk-mitigation"
              value={form.mitigation_plan}
              onChange={(e) => update('mitigation_plan', e.target.value)}
              placeholder="Describe mitigation actions..."
              rows={3}
            />
          </div>

          {/* Mitigation Status */}
          <div className="space-y-1.5">
            <Label>Mitigation Status</Label>
            <Select value={form.mitigation_status} onValueChange={(v) => update('mitigation_status', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MITIGATION_STATUSES.map((ms) => (
                  <SelectItem key={ms} value={ms}>
                    {ms.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Owner */}
          <div className="space-y-1.5">
            <Label htmlFor="risk-owner">Owner ID</Label>
            <Input
              id="risk-owner"
              value={form.owner_id}
              onChange={(e) => update('owner_id', e.target.value)}
              placeholder="Risk owner"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="risk-due">Due Date</Label>
              <Input
                id="risk-due"
                type="date"
                value={form.due_date}
                onChange={(e) => update('due_date', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="risk-review">Review Date</Label>
              <Input
                id="risk-review"
                type="date"
                value={form.review_date}
                onChange={(e) => update('review_date', e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || !form.title.trim()}>
            {saving ? 'Saving...' : isCreate ? 'Create Risk' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

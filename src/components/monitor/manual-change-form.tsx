'use client';

import { useState } from 'react';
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
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import { POLICY_DOMAINS } from '@/lib/constants/policy-domains';

const EVENT_TYPES = [
  { value: 'regulatory_update', label: 'Regulatory Update' },
  { value: 'legal_change', label: 'Legal Change' },
  { value: 'industry_standard', label: 'Industry Standard' },
  { value: 'internal_change', label: 'Internal Change' },
  { value: 'vendor_change', label: 'Vendor Change' },
  { value: 'org_restructure', label: 'Org Restructure' },
];

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'informational'];

export function ManualChangeForm({ onCreated }: { onCreated?: () => void }) {
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('internal_change');
  const [severity, setSeverity] = useState('medium');
  const [summary, setSummary] = useState('');
  const [domains, setDomains] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  function toggleDomain(id: string) {
    setDomains((prev) => prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || domains.length === 0) {
      toast.error('Title and at least one domain are required.');
      return;
    }
    setSubmitting(true);
    const { error } = await api.post('/changes', {
      event_type: eventType,
      title,
      summary: summary || undefined,
      affected_domains: domains,
      severity,
    });
    setSubmitting(false);
    if (error) { toast.error(error); return; }
    toast.success('Change logged successfully.');
    setTitle(''); setSummary(''); setDomains([]);
    onCreated?.();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Log Internal Change</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brief description of the change" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Event Type</Label>
              <Select value={eventType} onValueChange={setEventType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Severity</Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="summary">Summary (optional)</Label>
            <textarea
              id="summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full min-h-[80px] rounded-md border bg-transparent px-3 py-2 text-sm"
              placeholder="Detailed description..."
            />
          </div>
          <div className="space-y-2">
            <Label>Affected Policy Domains</Label>
            <div className="flex flex-wrap gap-2">
              {POLICY_DOMAINS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDomain(d.id)}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                    domains.includes(d.id)
                      ? 'bg-brand text-white border-brand'
                      : 'bg-transparent border-border text-muted-foreground hover:border-brand/50'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" disabled={submitting}>{submitting ? 'Logging...' : 'Log Change'}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LifecycleBar } from './lifecycle-bar';
import { Send, CheckCircle, XCircle, Globe, Archive, Sparkles, Loader2 } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { usePolicyStore } from '@/lib/stores/policy-store';
import { toast } from 'sonner';
import type { Policy, PolicyStatus } from '@/types/policy';


function getInitials(name?: string) {
  if (!name) return '?';
  return name.split(' ').map((p) => p[0]).join('').toUpperCase().slice(0, 2);
}

export function PolicyDetailHeader({ policy }: { policy: Policy }) {
  const { updatePolicy, generatingPolicies, startGenerating, stopGenerating } = usePolicyStore();
  const isGenerating = generatingPolicies.includes(policy.id);

  async function handleAction(action: string) {
    const { data, error } = await api.post<Policy>(`/policies/${policy.id}/${action}`);
    if (error) { toast.error(error); return; }
    if (data) {
      updatePolicy(policy.id, data);
      toast.success(`Policy ${action.replace('-', ' ')} successfully.`);
    }
  }

  async function handleGenerateContent() {
    startGenerating(policy.id);
    const { error } = await api.post<{ documentId: string; message: string }>(
      `/policies/${policy.id}/generate`
    );
    stopGenerating(policy.id);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Policy content generation started.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{policy.title}</h1>
          <div className="flex gap-2 flex-wrap">
            <Badge variant="outline">{policy.domain}</Badge>
            {policy.department?.name && <Badge variant="outline">{policy.department.name}</Badge>}
            {policy.compliance_frameworks.map((f) => (
              <Badge key={f} variant="secondary">{f}</Badge>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {policy.status === 'draft' && (
            <>
              <Button onClick={handleGenerateContent} size="sm" variant="outline" disabled={isGenerating}>
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-1" />
                )}
                Generate Content
              </Button>
              <Button onClick={() => handleAction('submit-review')} size="sm">
                <Send className="h-4 w-4 mr-1" />Submit for Review
              </Button>
            </>
          )}
          {policy.status === 'in_review' && (
            <>
              <Button onClick={() => handleAction('approve')} size="sm" className="bg-success text-white hover:bg-success/90">
                <CheckCircle className="h-4 w-4 mr-1" />Approve
              </Button>
              <Button onClick={() => handleAction('request-changes')} size="sm" variant="outline">
                <XCircle className="h-4 w-4 mr-1" />Request Changes
              </Button>
            </>
          )}
          {policy.status === 'approved' && (
            <Button onClick={() => handleAction('publish')} size="sm">
              <Globe className="h-4 w-4 mr-1" />Publish
            </Button>
          )}
          {policy.status !== 'retired' && (
            <Button onClick={() => handleAction('retire')} size="sm" variant="ghost" className="text-muted-foreground">
              <Archive className="h-4 w-4 mr-1" />Retire
            </Button>
          )}
        </div>
      </div>

      <LifecycleBar status={policy.status} />

      <div className="flex items-center gap-6 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Owner:</span>
          <Avatar className="h-6 w-6">
            <AvatarFallback className="text-xs">{getInitials(policy.owner?.display_name)}</AvatarFallback>
          </Avatar>
          <span>{policy.owner?.display_name ?? 'Unknown'}</span>
        </div>
        <span>Version {policy.version}</span>
        {policy.last_reviewed_at && <span>Last reviewed: {new Date(policy.last_reviewed_at).toLocaleDateString()}</span>}
        {policy.next_review_at && <span>Next review: {new Date(policy.next_review_at).toLocaleDateString()}</span>}
      </div>
    </div>
  );
}

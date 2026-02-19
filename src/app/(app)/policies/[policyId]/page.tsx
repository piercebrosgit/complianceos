"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PolicyDetailHeader } from '@/components/policies/policy-detail-header';
import { PolicyDocumentsTab } from '@/components/policies/policy-documents-tab';
import { PolicyReviewsTab } from '@/components/policies/policy-reviews-tab';
import { PolicyChangesTab } from '@/components/policies/policy-changes-tab';
import { PolicyAuditTab } from '@/components/policies/policy-audit-tab';
import { api } from '@/lib/utils/api-client';
import { usePolicyStore } from '@/lib/stores/policy-store';
import type { Policy } from '@/types/policy';

export default function PolicyDetailPage() {
  const params = useParams<{ policyId: string }>();
  const { currentPolicy, setCurrentPolicy } = usePolicyStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.policyId) return;
    api.get<Policy>(`/policies/${params.policyId}`).then(({ data }) => {
      setCurrentPolicy(data ?? null);
      setLoading(false);
    });
    return () => setCurrentPolicy(null);
  }, [params.policyId, setCurrentPolicy]);

  if (loading) {
    return <div className="text-center py-12 text-muted-foreground">Loading policy...</div>;
  }

  if (!currentPolicy) {
    return <div className="text-center py-12 text-muted-foreground">Policy not found.</div>;
  }

  return (
    <div className="space-y-6">
      <PolicyDetailHeader policy={currentPolicy} />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
          <TabsTrigger value="changes">Changes</TabsTrigger>
          <TabsTrigger value="audit">Audit</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="space-y-4">
            {currentPolicy.description && (
              <div>
                <h3 className="font-medium mb-1">Description</h3>
                <p className="text-sm text-muted-foreground">{currentPolicy.description}</p>
              </div>
            )}
            <div className="grid gap-4 grid-cols-2 md:grid-cols-4 text-sm">
              <div>
                <span className="text-muted-foreground">Domain</span>
                <p className="font-medium">{currentPolicy.domain}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Department</span>
                <p className="font-medium">{currentPolicy.department?.name ?? '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Version</span>
                <p className="font-medium">{currentPolicy.version}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Review Cycle</span>
                <p className="font-medium">{currentPolicy.review_cycle_days} days</p>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <PolicyDocumentsTab policyId={currentPolicy.id} />
        </TabsContent>

        <TabsContent value="reviews" className="mt-4">
          <PolicyReviewsTab policyId={currentPolicy.id} />
        </TabsContent>

        <TabsContent value="changes" className="mt-4">
          <PolicyChangesTab policyId={currentPolicy.id} />
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <PolicyAuditTab policyId={currentPolicy.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

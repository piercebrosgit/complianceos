'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Shield, AlertTriangle, Clock, Plus, ClipboardList, PenLine } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/utils/api-client';
import { PolicyCard } from './policy-card';
import type { Policy } from '@/types/policy';

interface PolicyDashboardProps {
  onCreatePolicy?: () => void;
}

export function PolicyDashboard({ onCreatePolicy }: PolicyDashboardProps) {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Policy[]>('/policies').then(({ data }) => {
      setPolicies(data ?? []);
      setLoading(false);
    });
  }, []);

  const counts = {
    total: policies.length,
    published: policies.filter((p) => p.status === 'published').length,
    needsUpdate: policies.filter((p) => p.status === 'needs_update').length,
    inReview: policies.filter((p) => p.status === 'in_review').length,
    overdue: policies.filter((p) => p.next_review_at && new Date(p.next_review_at) < new Date()).length,
  };

  const recentPolicies = policies.slice(0, 6);

  if (loading) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-brand" />
              <span className="text-2xl font-bold">{counts.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Published</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{counts.published}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Needs Update</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <span className="text-2xl font-bold">{counts.needsUpdate}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-brand" />
              <span className="text-2xl font-bold">{counts.inReview}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">{counts.overdue}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="flex gap-3 flex-wrap">
        <Button onClick={onCreatePolicy}>
          <Plus className="h-4 w-4 mr-2" />Create Policy
        </Button>
        <Link href="/compliance">
          <Button variant="outline"><Shield className="h-4 w-4 mr-2" />Compliance Check</Button>
        </Link>
        <Link href="/monitor">
          <Button variant="outline"><PenLine className="h-4 w-4 mr-2" />Log Change</Button>
        </Link>
      </div>

      {/* Recent policies */}
      {recentPolicies.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Recent Policies</h2>
            <Link href="/policies/list">
              <Button variant="ghost" size="sm">View all</Button>
            </Link>
          </div>
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {recentPolicies.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

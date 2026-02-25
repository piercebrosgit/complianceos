'use client';

import { useState } from 'react';
import { PolicyDashboard } from '@/components/policies/policy-dashboard';
import { CreatePolicyDialog } from '@/components/compliance/create-policy-dialog';

export default function PoliciesPage() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Policies</h1>
        <p className="text-muted-foreground">Manage organizational policies and compliance.</p>
      </div>
      <PolicyDashboard onCreatePolicy={() => setCreateOpen(true)} />
      <CreatePolicyDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

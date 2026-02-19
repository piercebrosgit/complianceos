import { PolicyDashboard } from '@/components/policies/policy-dashboard';

export default function PoliciesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Policies</h1>
        <p className="text-muted-foreground">Manage organizational policies and compliance.</p>
      </div>
      <PolicyDashboard />
    </div>
  );
}

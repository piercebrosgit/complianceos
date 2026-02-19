import { PolicyList } from '@/components/policies/policy-list';

export default function AllPoliciesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">All Policies</h1>
        <p className="text-muted-foreground">View and filter all policies.</p>
      </div>
      <PolicyList />
    </div>
  );
}

import { RiskDashboard } from '@/components/risks/risk-dashboard';

export default function RisksPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Risk Register</h1>
        <p className="text-muted-foreground">Track, assess, and mitigate organizational risks.</p>
      </div>
      <RiskDashboard />
    </div>
  );
}

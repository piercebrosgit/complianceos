import Link from 'next/link';
import { CoverageMap } from '@/components/compliance/coverage-map';
import { ComplianceScoreCard } from '@/components/compliance/compliance-score';

export default function CompliancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compliance</h1>
        <p className="text-muted-foreground">Compliance coverage and gap analysis.</p>
      </div>
      <ComplianceScoreCard />
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <Link
          href="/compliance/mappings"
          className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors"
        >
          <h3 className="font-semibold">Control Mappings</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Map compliance controls to policies and track coverage at the control level.
          </p>
        </Link>
        <Link
          href="/compliance/assessments"
          className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors"
        >
          <h3 className="font-semibold">Assessment History</h3>
          <p className="text-sm text-muted-foreground mt-1">
            View compliance assessment snapshots and track scores over time.
          </p>
        </Link>
      </div>
      <div>
        <h2 className="text-lg font-semibold mb-3">Coverage Map</h2>
        <CoverageMap />
      </div>
    </div>
  );
}

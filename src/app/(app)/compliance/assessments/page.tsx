import { AssessmentHistory } from '@/components/compliance/assessment-history';

export default function ComplianceAssessmentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Assessment History</h1>
        <p className="text-muted-foreground">View compliance assessment snapshots and trends.</p>
      </div>
      <AssessmentHistory />
    </div>
  );
}

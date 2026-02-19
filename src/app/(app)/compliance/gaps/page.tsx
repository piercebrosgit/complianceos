import { GapList } from '@/components/compliance/gap-list';

export default function GapAnalysisPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gap Analysis</h1>
        <p className="text-muted-foreground">Identify compliance gaps across frameworks.</p>
      </div>
      <GapList />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/utils/api-client";
import type { GrcProcessWithRuns, GrcProcessRun } from "@/types/grc-process";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChecklistRunner } from "./checklist-runner";

const frequencyLabels: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semi_annual: 'Semi-Annual',
  annual: 'Annual',
};

export function ProcessDetail({ processId }: { processId: string }) {
  const [data, setData] = useState<GrcProcessWithRuns | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get<GrcProcessWithRuns>(`/processes/${processId}`).then(({ data: d }) => {
      setData(d ?? null);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, [processId]);

  const handleRunUpdate = (updated: GrcProcessRun) => {
    if (!data) return;
    setData({
      ...data,
      runs: data.runs.map((r) => (r.id === updated.id ? updated : r)),
    });
  };

  if (loading) return <p className="text-muted-foreground text-center py-8">Loading...</p>;
  if (!data) return <p className="text-muted-foreground text-center py-8">Process not found</p>;

  const currentRun = data.runs.find((r) =>
    r.status === "in_progress" || r.status === "pending" || r.status === "overdue"
  );
  const pastRuns = data.runs.filter((r) => r.status === "completed" || r.status === "skipped");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{data.title}</h1>
        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
          <Badge variant="outline">{frequencyLabels[data.frequency]}</Badge>
          {data.category && <span>{data.category}</span>}
          {data.description && <span>{data.description}</span>}
        </div>
      </div>

      {currentRun ? (
        <Card>
          <CardHeader>
            <CardTitle>Current Run</CardTitle>
          </CardHeader>
          <CardContent>
            <ChecklistRunner run={currentRun} processId={processId} onUpdate={handleRunUpdate} />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            No active run. A new run will be created automatically.
          </CardContent>
        </Card>
      )}

      {pastRuns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Run History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pastRuns.map((run) => (
                <div key={run.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{run.period_label}</span>
                    <Badge className={run.status === "completed" ? "bg-success-subtle-bg text-success-subtle-text" : "bg-muted"}>
                      {run.status}
                    </Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {run.completed_at ? new Date(run.completed_at).toLocaleDateString() : "\u2014"}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

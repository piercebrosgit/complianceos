'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/utils/api-client';
import type { ComplianceScore as ScoreType } from '@/types/compliance';

interface ExtendedScore extends ScoreType {
  has_control_data?: boolean;
}

export function ComplianceScoreCard() {
  const [score, setScore] = useState<ExtendedScore | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<ExtendedScore>('/compliance/score').then(({ data }) => {
      setScore(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="text-center py-8 text-muted-foreground">Calculating...</div>;
  if (!score) return null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Overall Compliance Score</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-4">
            <div>
              <div className="text-3xl font-bold">{score.overall_percentage}%</div>
              <p className="text-xs text-muted-foreground">Domain-level</p>
            </div>
            {score.has_control_data && score.control_level_percentage != null && (
              <div>
                <div className="text-3xl font-bold text-brand">{score.control_level_percentage}%</div>
                <p className="text-xs text-muted-foreground">Control-level</p>
              </div>
            )}
          </div>
          <Progress value={score.overall_percentage} className="mt-2" />
          <p className="text-xs text-muted-foreground mt-1">{score.total_covered} / {score.total_applicable} domains covered</p>
        </CardContent>
      </Card>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        {score.frameworks.map((fw) => (
          <Card key={fw.framework_id}>
            <CardContent className="pt-4">
              <p className="text-xs font-medium text-muted-foreground mb-1">{fw.framework_label}</p>
              <p className="text-lg font-bold">{fw.percentage}%</p>
              <Progress value={fw.percentage} className="mt-1 h-1" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

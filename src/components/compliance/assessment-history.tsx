'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronDown, ChevronRight, Play } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import type { ComplianceAssessment, ControlScoreEntry } from '@/types/compliance';

export function AssessmentHistory() {
  const [assessments, setAssessments] = useState<ComplianceAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [frameworkFilter, setFrameworkFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const fetchAssessments = useCallback(async () => {
    const params = frameworkFilter !== 'all' ? `?framework=${frameworkFilter}` : '';
    const { data } = await api.get<ComplianceAssessment[]>(`/compliance/assessments${params}`);
    setAssessments(data ?? []);
    setLoading(false);
  }, [frameworkFilter]);

  useEffect(() => {
    fetchAssessments();
  }, [fetchAssessments]);

  const handleRunAssessment = async () => {
    setRunning(true);
    const framework = frameworkFilter !== 'all' ? frameworkFilter : 'general';
    await api.post('/compliance/assessments', {
      framework,
      assessment_type: 'manual',
    });
    await fetchAssessments();
    setRunning(false);
  };

  // Unique frameworks for filter
  const frameworks = [...new Set(assessments.map((a) => a.framework))];

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading assessments...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Select value={frameworkFilter} onValueChange={setFrameworkFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All frameworks" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Frameworks</SelectItem>
            {frameworks.map((fw) => (
              <SelectItem key={fw} value={fw}>
                {fw}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={handleRunAssessment} disabled={running} size="sm">
          <Play className="h-3.5 w-3.5 mr-1.5" />
          {running ? 'Running...' : 'Run Assessment'}
        </Button>
      </div>

      {assessments.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No assessments yet. Run your first assessment to create a snapshot.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {assessments.map((assessment) => {
            const isExpanded = expandedId === assessment.id;
            const controlScores = (assessment.control_scores ?? []) as ControlScoreEntry[];

            return (
              <Card key={assessment.id}>
                <CardHeader
                  className="cursor-pointer py-3"
                  onClick={() => setExpandedId(isExpanded ? null : assessment.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                      <div>
                        <CardTitle className="text-sm">{assessment.framework}</CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {new Date(assessment.assessment_date).toLocaleDateString()} &middot;{' '}
                          {assessment.assessment_type}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold">{assessment.overall_score}%</span>
                      <Badge variant="outline" className="text-xs">
                        {assessment.total_controls} controls
                      </Badge>
                      {assessment.gap_count > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {assessment.gap_count} gaps
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Progress value={assessment.overall_score} className="mt-2 h-1.5" />
                </CardHeader>

                {isExpanded && (
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-5 gap-2 text-center text-xs mb-3">
                      <div>
                        <p className="font-medium text-success-subtle-text">{assessment.covered_controls}</p>
                        <p className="text-muted-foreground">Full</p>
                      </div>
                      <div>
                        <p className="font-medium text-warning-subtle-text">{assessment.partial_controls}</p>
                        <p className="text-muted-foreground">Partial</p>
                      </div>
                      <div>
                        <p className="font-medium text-brand-subtle-text">{assessment.compensating_controls}</p>
                        <p className="text-muted-foreground">Compensating</p>
                      </div>
                      <div>
                        <p className="font-medium">{assessment.not_applicable_controls}</p>
                        <p className="text-muted-foreground">N/A</p>
                      </div>
                      <div>
                        <p className="font-medium text-destructive">{assessment.gap_count}</p>
                        <p className="text-muted-foreground">Gaps</p>
                      </div>
                    </div>

                    {controlScores.length > 0 && (
                      <div className="border rounded-md max-h-60 overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-background">
                            <tr className="border-b">
                              <th className="text-left py-1.5 px-2 font-medium">Control</th>
                              <th className="text-left py-1.5 px-2 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {controlScores.map((cs, idx) => (
                              <tr key={idx} className="border-b last:border-0">
                                <td className="py-1 px-2">
                                  <span className="font-mono text-muted-foreground">{cs.control_id}</span>
                                  {cs.control_title && (
                                    <span className="ml-1.5">{cs.control_title}</span>
                                  )}
                                </td>
                                <td className="py-1 px-2">
                                  <Badge
                                    variant="outline"
                                    className={`text-xs ${
                                      cs.coverage_status === 'full'
                                        ? 'border-success text-success-subtle-text'
                                        : cs.coverage_status === 'partial'
                                          ? 'border-warning text-warning-subtle-text'
                                          : cs.coverage_status === 'none'
                                            ? 'border-destructive text-destructive'
                                            : ''
                                    }`}
                                  >
                                    {cs.coverage_status}
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {assessment.notes && (
                      <p className="text-xs text-muted-foreground mt-2">{assessment.notes}</p>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

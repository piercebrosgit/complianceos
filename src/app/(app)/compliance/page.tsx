'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CoverageMap } from '@/components/compliance/coverage-map';
import { ComplianceScoreCard } from '@/components/compliance/compliance-score';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { AlertTriangle, PlayCircle, TrendingUp, Shield } from 'lucide-react';
import { GapSummaryWidget } from '@/components/compliance/gap-summary-widget';

interface DashboardData {
  overall_score: number;
  regulation_scores: Array<{
    regulation_id: string;
    regulation_name: string;
    score: number;
    total: number;
    compliant: number;
    partial: number;
    non_compliant: number;
  }>;
  recent_alerts: Array<{
    id: string;
    title: string;
    severity: string;
    created_at: string;
  }>;
  pending_assessments: number;
  score_history: Array<{ date: string; score: number }>;
}

export default function CompliancePage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [assessing, setAssessing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      const res = await fetch('/api/v1/compliance/dashboard');
      if (res.ok) {
        const data = await res.json();
        setDashboard(data);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  async function runAssessment() {
    setAssessing(true);
    try {
      const res = await fetch('/api/v1/compliance/assess', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Assessment complete: ${data.total_assessed} mappings assessed`);
        fetchDashboard();
      } else {
        toast.error(data.error || 'Assessment failed');
      }
    } catch (err) {
      toast.error('Failed to run assessment');
    } finally {
      setAssessing(false);
    }
  }

  function getScoreColor(score: number): string {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  }

  function getSeverityVariant(severity: string): 'destructive' | 'secondary' | 'outline' {
    if (severity === 'high') return 'destructive';
    if (severity === 'medium') return 'secondary';
    return 'outline';
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compliance</h1>
          <p className="text-muted-foreground">Compliance coverage and gap analysis.</p>
        </div>
        <Button onClick={runAssessment} disabled={assessing}>
          <PlayCircle className="h-4 w-4 mr-2" />
          {assessing ? 'Assessing...' : 'Run Assessment'}
        </Button>
      </div>

      {/* Overall Score & Stats */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overall Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-4xl font-bold ${dashboard ? getScoreColor(dashboard.overall_score) : ''}`}>
              {dashboard ? `${dashboard.overall_score.toFixed(1)}%` : '—'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Assessments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold">{dashboard?.pending_assessments ?? '—'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold">{dashboard?.recent_alerts.length ?? '—'}</div>
          </CardContent>
        </Card>
      </div>

      <ComplianceScoreCard />

      {/* Regulation Scores Grid */}
      {dashboard && dashboard.regulation_scores.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Score by Regulation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {dashboard.regulation_scores.map((reg) => (
                <div key={reg.regulation_id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-sm truncate">{reg.regulation_name}</span>
                    <span className={`text-sm font-bold ${getScoreColor(reg.score)}`}>
                      {reg.score.toFixed(0)}%
                    </span>
                  </div>
                  <Progress value={reg.score} className="h-2" />
                  <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
                    <span>{reg.compliant} compliant</span>
                    <span>{reg.partial} partial</span>
                    <span>{reg.non_compliant} gaps</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gap Analysis Summary */}
      <GapSummaryWidget />

      {/* Quick Links */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
        <Link href="/compliance/gaps" className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors">
          <h3 className="font-semibold">Gap Analysis</h3>
          <p className="text-sm text-muted-foreground mt-1">
            View compliance gaps and track remediation progress on the project board.
          </p>
        </Link>
        <Link href="/compliance/mappings" className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors">
          <h3 className="font-semibold">Control Mappings</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Map compliance controls to policies and track coverage at the control level.
          </p>
        </Link>
        <Link href="/compliance/assessments" className="block rounded-lg border p-4 hover:bg-muted/50 transition-colors">
          <h3 className="font-semibold">Assessment History</h3>
          <p className="text-sm text-muted-foreground mt-1">
            View compliance assessment snapshots and track scores over time.
          </p>
        </Link>
      </div>

      {/* Recent Alerts */}
      {dashboard && dashboard.recent_alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Recent Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboard.recent_alerts.map((alert) => (
                <div key={alert.id} className="flex items-start gap-3 rounded-lg border p-3">
                  <Badge variant={getSeverityVariant(alert.severity)}>{alert.severity}</Badge>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{alert.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(alert.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Coverage Map */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Coverage Map</h2>
        <CoverageMap />
      </div>
    </div>
  );
}

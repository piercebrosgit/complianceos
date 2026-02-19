'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/lib/utils/api-client';
import { cn } from '@/lib/utils';
import {
  getRiskLevel,
  getRiskLevelColor,
  RISK_CATEGORIES,
  RISK_STATUSES,
  type RiskEntry,
  type RiskSnapshot,
} from '@/types/risk';
import { RiskHeatmap } from './risk-heatmap';
import { RiskDetailDialog } from './risk-detail-dialog';
import { RiskTrendChart } from './risk-trend-chart';

export function RiskDashboard() {
  const [risks, setRisks] = useState<RiskEntry[]>([]);
  const [snapshots, setSnapshots] = useState<RiskSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRisk, setSelectedRisk] = useState<RiskEntry | null>(null);
  const [sortField, setSortField] = useState<keyof RiskEntry>('risk_score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const fetchRisks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const query = params.toString();
      const { data } = await api.get<RiskEntry[]>(`/risks${query ? `?${query}` : ''}`);
      setRisks(data ?? []);
    } catch {
      setRisks([]);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter]);

  const fetchSnapshots = useCallback(async () => {
    try {
      const { data } = await api.get<RiskSnapshot[]>('/risks/snapshots');
      setSnapshots(data ?? []);
    } catch {
      setSnapshots([]);
    }
  }, []);

  useEffect(() => {
    fetchRisks();
  }, [fetchRisks]);

  useEffect(() => {
    fetchSnapshots();
  }, [fetchSnapshots]);

  const today = new Date().toISOString().split('T')[0];

  const openRisks = risks.filter((r) => r.status !== 'closed');
  const criticalCount = risks.filter((r) => r.risk_score >= 20).length;
  const highCount = risks.filter((r) => r.risk_score >= 12 && r.risk_score < 20).length;
  const overdueCount = risks.filter(
    (r) => r.due_date && r.due_date < today && (r.status === 'open' || r.status === 'mitigating'),
  ).length;

  const handleSort = (field: keyof RiskEntry) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const sorted = [...risks].sort((a, b) => {
    const aVal = a[sortField] ?? '';
    const bVal = b[sortField] ?? '';
    if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const handleRowClick = (risk: RiskEntry) => {
    setSelectedRisk(risk);
    setDialogOpen(true);
  };

  const handleAddRisk = () => {
    setSelectedRisk(null);
    setDialogOpen(true);
  };

  const handleSaved = () => {
    fetchRisks();
    fetchSnapshots();
  };

  const levelBadge = (score: number) => {
    const level = getRiskLevel(score);
    const color = getRiskLevelColor(level);
    return <Badge className={cn(color, 'capitalize')}>{level}</Badge>;
  };

  const sortIndicator = (field: keyof RiskEntry) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? ' \u2191' : ' \u2193';
  };

  return (
    <div className="space-y-6">
      {/* Stats bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Risks</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{openRisks.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Critical</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">{criticalCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">High</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-warning-subtle-text">{highCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">{overdueCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>Risk Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <RiskHeatmap risks={risks} />
        </CardContent>
      </Card>

      {/* Trend chart */}
      <Card>
        <CardHeader>
          <CardTitle>Risk Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <RiskTrendChart snapshots={snapshots} />
        </CardContent>
      </Card>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {RISK_CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {RISK_STATUSES.map((st) => (
              <SelectItem key={st.value} value={st.value}>
                {st.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={handleAddRisk}>Add Risk</Button>
      </div>

      {/* Risk table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">Loading risks...</div>
          ) : sorted.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              No risks found. Click &quot;Add Risk&quot; to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th
                      className="cursor-pointer px-4 py-3 text-left font-medium"
                      onClick={() => handleSort('title')}
                    >
                      Title{sortIndicator('title')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-left font-medium"
                      onClick={() => handleSort('category')}
                    >
                      Category{sortIndicator('category')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-center font-medium"
                      onClick={() => handleSort('likelihood')}
                    >
                      Likelihood{sortIndicator('likelihood')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-center font-medium"
                      onClick={() => handleSort('impact')}
                    >
                      Impact{sortIndicator('impact')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-center font-medium"
                      onClick={() => handleSort('risk_score')}
                    >
                      Risk Score{sortIndicator('risk_score')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-left font-medium"
                      onClick={() => handleSort('status')}
                    >
                      Status{sortIndicator('status')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-left font-medium"
                      onClick={() => handleSort('owner_id')}
                    >
                      Owner{sortIndicator('owner_id')}
                    </th>
                    <th
                      className="cursor-pointer px-4 py-3 text-left font-medium"
                      onClick={() => handleSort('due_date')}
                    >
                      Due Date{sortIndicator('due_date')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((risk) => (
                    <tr
                      key={risk.id}
                      className="cursor-pointer border-b transition-colors hover:bg-muted/30"
                      onClick={() => handleRowClick(risk)}
                    >
                      <td className="px-4 py-3 font-medium">{risk.title}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="capitalize">
                          {risk.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">{risk.likelihood}</td>
                      <td className="px-4 py-3 text-center">{risk.impact}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="mr-1">{risk.risk_score}</span>
                        {levelBadge(risk.risk_score)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary" className="capitalize">
                          {risk.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{risk.owner_id ?? '\u2014'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{risk.due_date ?? '\u2014'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail dialog */}
      <RiskDetailDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        risk={selectedRisk}
        onSaved={handleSaved}
      />
    </div>
  );
}

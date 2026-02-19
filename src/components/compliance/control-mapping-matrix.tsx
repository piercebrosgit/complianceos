'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import type { ComplianceMapping, CoverageStatus } from '@/types/compliance';

interface Standard {
  id: string;
  framework: string;
  version: string;
  name: string;
  controls: Array<{ id: string; title: string; description: string }>;
}

interface Policy {
  id: string;
  title: string;
}

const STATUS_COLORS: Record<CoverageStatus, string> = {
  full: 'bg-success-subtle-bg text-success-subtle-text',
  partial: 'bg-warning-subtle-bg text-warning-subtle-text',
  compensating: 'bg-brand-subtle-bg text-brand-subtle-text',
  not_applicable: 'bg-muted text-muted-foreground',
  none: 'bg-destructive/10 text-destructive',
};

const STATUS_LABELS: Record<CoverageStatus, string> = {
  full: 'Full',
  partial: 'Partial',
  compensating: 'Comp.',
  not_applicable: 'N/A',
  none: 'None',
};

export function ControlMappingMatrix() {
  const [standards, setStandards] = useState<Standard[]>([]);
  const [selectedStandardId, setSelectedStandardId] = useState<string>('');
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [mappings, setMappings] = useState<ComplianceMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoMapping, setAutoMapping] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<Standard[]>('/standards'),
      api.get<Policy[]>('/policies'),
    ]).then(([stdRes, polRes]) => {
      setStandards(stdRes.data ?? []);
      setPolicies((polRes.data ?? []).map((p) => ({ id: p.id, title: (p as unknown as { id: string; title: string }).title })));
      setLoading(false);
    });
  }, []);

  const fetchMappings = useCallback(async () => {
    if (!selectedStandardId) return;
    const { data } = await api.get<ComplianceMapping[]>(
      `/compliance/mappings?standard_id=${selectedStandardId}`
    );
    setMappings(data ?? []);
  }, [selectedStandardId]);

  useEffect(() => {
    fetchMappings();
  }, [fetchMappings]);

  const selectedStandard = standards.find((s) => s.id === selectedStandardId);
  const controls = (selectedStandard?.controls ?? []) as Array<{
    id: string;
    title: string;
    description: string;
  }>;

  // Build matrix: for each control, what's the status per policy?
  const getCellStatus = (controlId: string, policyId: string): CoverageStatus | null => {
    const mapping = mappings.find(
      (m) => m.control_id === controlId && m.policy_id === policyId
    );
    return mapping?.coverage_status ?? null;
  };

  const handleCellClick = async (controlId: string, policyId: string, controlTitle: string) => {
    const existing = mappings.find(
      (m) => m.control_id === controlId && m.policy_id === policyId
    );

    const statuses: CoverageStatus[] = ['none', 'partial', 'full', 'compensating', 'not_applicable'];
    const currentIdx = existing ? statuses.indexOf(existing.coverage_status) : -1;
    const nextStatus = statuses[(currentIdx + 1) % statuses.length];

    if (existing) {
      await api.patch(`/compliance/mappings/${existing.id}`, {
        coverage_status: nextStatus,
      });
    } else {
      await api.post('/compliance/mappings', {
        policy_id: policyId,
        standard_id: selectedStandardId,
        control_id: controlId,
        control_title: controlTitle,
        coverage_status: nextStatus,
      });
    }

    fetchMappings();
  };

  const handleAutoMap = async () => {
    if (!selectedStandard) return;
    setAutoMapping(true);
    await api.post('/compliance/auto-map', {
      standard_id: selectedStandardId,
      framework: selectedStandard.framework,
    });
    setAutoMapping(false);
  };

  // Score summary
  const totalMappings = mappings.length;
  const scored = mappings.filter((m) => m.coverage_status !== 'not_applicable');
  const fullCount = mappings.filter((m) => m.coverage_status === 'full').length;
  const partialCount = mappings.filter((m) => m.coverage_status === 'partial').length;
  const compCount = mappings.filter((m) => m.coverage_status === 'compensating').length;
  const applicable = scored.length;
  const score = applicable > 0
    ? Math.round(((fullCount * 1.0 + partialCount * 0.5 + compCount * 0.75) / applicable) * 100)
    : 0;

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading standards...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center gap-3">
        <Select value={selectedStandardId} onValueChange={setSelectedStandardId}>
          <SelectTrigger className="w-[300px]">
            <SelectValue placeholder="Select a standard..." />
          </SelectTrigger>
          <SelectContent>
            {standards.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.framework} {s.version}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedStandardId && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoMap}
            disabled={autoMapping}
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            {autoMapping ? 'Auto-mapping...' : 'Auto-Map'}
          </Button>
        )}
      </div>

      {/* Score summary */}
      {selectedStandardId && totalMappings > 0 && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-4 text-sm">
              <span className="font-medium">Control Score: {score}%</span>
              <Badge variant="outline">{totalMappings} mappings</Badge>
              <Badge className={STATUS_COLORS.full}>{fullCount} full</Badge>
              <Badge className={STATUS_COLORS.partial}>{partialCount} partial</Badge>
              <Badge className={STATUS_COLORS.compensating}>{compCount} compensating</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Matrix */}
      {selectedStandardId && controls.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No controls found for this standard. Controls can be populated via the Standards knowledgebase.
          </CardContent>
        </Card>
      )}

      {controls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Control × Policy Matrix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 font-medium min-w-[200px]">Control</th>
                    {policies.slice(0, 10).map((p) => (
                      <th key={p.id} className="text-center py-2 px-1 font-medium max-w-[100px] truncate" title={p.title}>
                        {p.title.length > 12 ? `${p.title.slice(0, 12)}...` : p.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {controls.map((ctrl) => (
                    <tr key={ctrl.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-1.5 px-2">
                        <span className="font-mono text-muted-foreground">{ctrl.id}</span>
                        <span className="ml-1.5">{ctrl.title}</span>
                      </td>
                      {policies.slice(0, 10).map((p) => {
                        const status = getCellStatus(ctrl.id, p.id);
                        return (
                          <td key={p.id} className="text-center py-1.5 px-1">
                            <button
                              onClick={() => handleCellClick(ctrl.id, p.id, ctrl.title)}
                              className={`inline-block rounded px-1.5 py-0.5 text-xs cursor-pointer hover:ring-1 hover:ring-ring ${
                                status ? STATUS_COLORS[status] : 'bg-muted/30 text-muted-foreground'
                              }`}
                            >
                              {status ? STATUS_LABELS[status] : '—'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

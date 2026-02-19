'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/utils/api-client';
import type { ComplianceGap } from '@/types/compliance';

export function GapList() {
  const [gaps, setGaps] = useState<ComplianceGap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<ComplianceGap[]>('/compliance/gaps').then(({ data }) => {
      setGaps(data ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="text-center py-12 text-muted-foreground">Analyzing gaps...</div>;

  // Group by framework
  const grouped: Record<string, ComplianceGap[]> = {};
  gaps.forEach((gap) => {
    if (!grouped[gap.framework]) grouped[gap.framework] = [];
    grouped[gap.framework].push(gap);
  });

  return (
    <div className="space-y-4">
      {Object.keys(grouped).length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No compliance gaps found. Great job!</div>
      ) : (
        Object.entries(grouped).map(([framework, fGaps]) => (
          <Card key={framework}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{framework}</CardTitle>
                <Badge variant="outline">{fGaps.length} gap{fGaps.length !== 1 ? 's' : ''}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {fGaps.map((gap, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{gap.domain}</p>
                      <p className="text-xs text-muted-foreground">{gap.description}</p>
                    </div>
                    <Link href={`/policies/new/phase-1?domain=${gap.domain}`}>
                      <Button size="sm" variant="outline">
                        <Plus className="h-3 w-3 mr-1" />Create Policy
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/utils/api-client';

interface DocItem {
  id: string;
  section_count?: number;
}

export function UsageStats() {
  const [docCount, setDocCount] = useState(0);
  const [sectionCount, setSectionCount] = useState(0);

  const tokensUsed = 0;
  const tokenLimit = 100000;
  const percentage = Math.round((tokensUsed / tokenLimit) * 100);

  useEffect(() => {
    api.get<DocItem[]>('/documents').then(({ data }) => {
      if (data) {
        setDocCount(data.length);
        setSectionCount(
          data.reduce((sum, d) => sum + (d.section_count ?? 0), 0)
        );
      }
    });
  }, []);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-blue-600" />
          Usage
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Tokens</span>
          <span className="font-medium">
            {tokensUsed.toLocaleString()} / {tokenLimit.toLocaleString()}
          </span>
        </div>
        <Progress value={percentage} className="h-2" />
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div>
            <p className="text-2xl font-bold">{docCount}</p>
            <p className="text-xs text-muted-foreground">Docs created</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{sectionCount}</p>
            <p className="text-xs text-muted-foreground">Sections generated</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

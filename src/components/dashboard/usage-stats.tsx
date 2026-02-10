'use client';

import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

export function UsageStats() {
  // TODO: Fetch real usage data from API
  const tokensUsed = 12450;
  const tokenLimit = 100000;
  const percentage = Math.round((tokensUsed / tokenLimit) * 100);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-blue-600" />
          Usage Today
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
            <p className="text-2xl font-bold">3</p>
            <p className="text-xs text-muted-foreground">Docs created</p>
          </div>
          <div>
            <p className="text-2xl font-bold">12</p>
            <p className="text-xs text-muted-foreground">Sections generated</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

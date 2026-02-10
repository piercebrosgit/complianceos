'use client';

import { ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function ValidatorShortcut() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          Validator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Run validation checks on your documents for consistency and accuracy.
        </p>
        <Button variant="outline" className="w-full min-h-[48px]" disabled>
          <ShieldCheck className="mr-2 h-4 w-4" />
          Run Validation
        </Button>
      </CardContent>
    </Card>
  );
}

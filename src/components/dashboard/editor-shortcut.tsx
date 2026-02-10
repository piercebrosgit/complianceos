'use client';

import Link from 'next/link';
import { PenLine } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function EditorShortcut() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <PenLine className="h-4 w-4 text-blue-600" />
          Editor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Jump back into editing your most recent document.
        </p>
        <Link href="/documents/new/phase-1">
          <Button variant="outline" className="w-full min-h-[48px]">
            <PenLine className="mr-2 h-4 w-4" />
            Open Editor
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

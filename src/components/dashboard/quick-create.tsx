'use client';

import Link from 'next/link';
import { Plus, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function QuickCreate() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Plus className="h-4 w-4 text-brand" />
          Quick Create
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Link href="/documents?create=true">
          <Button
            variant="outline"
            className="w-full h-auto flex-col gap-1 py-3 min-h-[48px]"
          >
            <Shield className="h-5 w-5 text-brand" />
            <span className="text-xs">New Policy</span>
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

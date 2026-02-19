'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import type { Standard, StandardControl } from '@/types/knowledgebase';

export default function StandardsPage() {
  const [standards, setStandards] = useState<Standard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Standard[]>('/standards').then(({ data }) => {
      setStandards(data ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Standards</h1>
          <p className="text-muted-foreground">Browse compliance standards and frameworks.</p>
        </div>
        <p className="text-muted-foreground py-8 text-center">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Standards</h1>
        <p className="text-muted-foreground">Browse compliance standards and frameworks.</p>
      </div>

      {standards.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">No standards found.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {standards.map((std) => {
            const controls = (std.controls ?? []) as StandardControl[];
            return (
              <Link key={std.id} href={`/standards/${std.id}`}>
                <Card className="h-full hover:border-brand transition-colors cursor-pointer">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base leading-tight">{std.name}</CardTitle>
                      <Badge variant="secondary" className="shrink-0 text-xs">
                        {std.version}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">
                      {std.issuing_body ?? std.framework}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {std.summary ?? 'No summary available.'}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {controls.length} control{controls.length !== 1 ? 's' : ''}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {std.domains.slice(0, 3).map((d) => (
                          <Badge key={d} variant="outline" className="text-xs">
                            {d.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                        {std.domains.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{std.domains.length - 3}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/utils/api-client';

interface Vendor {
  id: string;
  name: string;
  criticality: 'critical' | 'high' | 'medium' | 'low';
}

const criticalityOrder: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const criticalityStyles: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-success-subtle-bg text-success-subtle-text',
};

export function VendorRiskWidget({ className }: { className?: string }) {
  const [vendors, setVendors] = useState<Vendor[]>([]);

  useEffect(() => {
    api
      .get<Vendor[]>('/vendors')
      .then(({ data }) => {
        setVendors(
          (data ?? [])
            .sort(
              (a, b) =>
                (criticalityOrder[a.criticality] ?? 99) -
                (criticalityOrder[b.criticality] ?? 99),
            )
            .slice(0, 5),
        );
      });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Building2 className="h-4 w-4 text-brand" /> Vendor Risk
        </CardTitle>
      </CardHeader>
      <CardContent>
        {vendors.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground">
            <Building2 className="h-8 w-8" />
            <p className="text-sm">No vendors tracked</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {vendors.map((vendor) => (
              <li key={vendor.id}>
                <Link
                  href={`/vendors/${vendor.id}`}
                  className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <span className="truncate font-medium">{vendor.name}</span>
                  <Badge
                    variant="secondary"
                    className={criticalityStyles[vendor.criticality]}
                  >
                    {vendor.criticality}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

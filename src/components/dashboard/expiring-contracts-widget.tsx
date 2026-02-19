'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FileSignature, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/utils/api-client';
import type { Contract } from '@/types/contract';

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function ExpiringContractsWidget({ className }: { className?: string }) {
  const [contracts, setContracts] = useState<Contract[]>([]);

  useEffect(() => {
    api
      .get<Contract[]>('/contracts?expiring_within_days=30')
      .then(({ data }) => {
        setContracts(
          (data ?? [])
            .sort((a, b) => {
              const aDate = new Date(a.expiration_date!).getTime();
              const bDate = new Date(b.expiration_date!).getTime();
              return aDate - bDate;
            })
            .slice(0, 5)
        );
      });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <FileSignature className="h-4 w-4 text-brand" />
          Expiring Contracts
        </CardTitle>
      </CardHeader>
      <CardContent>
        {contracts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <FileSignature className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">
              No contracts expiring soon
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {contracts.map((contract) => {
              const days = daysUntil(contract.expiration_date!);
              const isUrgent = days <= 7;
              return (
                <Link
                  key={contract.id}
                  href={`/contracts/${contract.id}`}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors min-h-[48px]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {contract.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {days <= 0
                        ? 'Expires today'
                        : `${days} day${days !== 1 ? 's' : ''} left`}
                    </p>
                  </div>
                  {isUrgent && (
                    <Badge
                      variant="secondary"
                      className="bg-destructive/10 text-destructive text-xs ml-2 shrink-0"
                    >
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Urgent
                    </Badge>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

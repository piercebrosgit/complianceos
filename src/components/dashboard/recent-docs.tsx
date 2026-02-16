'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FileText, Clock, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/utils/api-client';

const statusColors: Record<string, string> = {
  draft: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  generating: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  review: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  complete: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
};

interface DocSummary {
  id: string;
  title: string;
  status: string;
  doc_type: string;
  origin?: 'created' | 'uploaded';
  updated_at: string;
}

export function RecentDocs({ className }: { className?: string }) {
  const [docs, setDocs] = useState<DocSummary[]>([]);

  useEffect(() => {
    api.get<DocSummary[]>('/documents').then(({ data }) => {
      if (data) setDocs(data.slice(0, 5));
    });
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Clock className="h-4 w-4 text-blue-600" />
          Recent Documents
        </CardTitle>
      </CardHeader>
      <CardContent>
        {docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <FileText className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No documents yet</p>
            <Link
              href="/documents/new/phase-1"
              className="text-sm text-blue-600 hover:underline mt-1"
            >
              Create your first document
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {docs.map((doc) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors min-h-[48px]"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">{doc.doc_type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {doc.origin === 'uploaded' && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <Upload className="h-3 w-3" />
                      Uploaded
                    </Badge>
                  )}
                  <Badge
                    variant="secondary"
                    className={cn('text-xs', statusColors[doc.status])}
                  >
                    {doc.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

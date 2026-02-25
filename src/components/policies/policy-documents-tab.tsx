'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, FileText, GripVertical } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/utils/api-client';
import type { PolicyDocument } from '@/types/policy';

export function PolicyDocumentsTab({ policyId }: { policyId: string }) {
  const [docs, setDocs] = useState<PolicyDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<PolicyDocument[]>(`/policies/${policyId}/documents`).then(({ data }) => {
      setDocs(data ?? []);
      setLoading(false);
    });
  }, [policyId]);

  if (loading) return <div className="text-center py-8 text-muted-foreground">Loading documents...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Documents ({docs.length})</h3>
        <Button size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-1" />Add Document
        </Button>
      </div>

      {docs.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No documents yet. Add documents to this policy.
        </div>
      ) : (
        <div className="space-y-2">
          {docs.map((pd) => (
            <Card key={pd.id}>
              <CardContent className="flex items-center gap-3 py-3">
                <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                <FileText className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/editor?doc=${pd.document_id}`}
                    className="font-medium hover:underline truncate block"
                  >
                    {pd.documents?.title ?? 'Untitled'}
                  </Link>
                </div>
                <Badge variant="outline">{pd.document_role}</Badge>
                {pd.is_required && <Badge variant="secondary">Required</Badge>}
                <Badge variant="outline">{pd.documents?.status ?? 'draft'}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

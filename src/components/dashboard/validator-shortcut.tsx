'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ImportDialog } from '@/components/import/import-dialog';
import { api } from '@/lib/utils/api-client';

interface DocumentListItem {
  id: string;
  title: string;
  origin?: 'created' | 'uploaded';
}

export function ValidatorShortcut() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    async function fetchDocs() {
      const { data } = await api.get<DocumentListItem[]>('/documents');
      if (data) {
        setDocuments(data);
        if (data.length > 0) setSelectedId(data[0].id);
      }
    }
    fetchDocs();
  }, []);

  function handleRun() {
    if (selectedId) {
      router.push(`/documents/${selectedId}/validate`);
    }
  }

  function handleImportSuccess(documentId: string) {
    router.push(`/documents/${documentId}/validate`);
  }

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

        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a document..." />
          </SelectTrigger>
          <SelectContent>
            {documents.map((doc) => (
              <SelectItem key={doc.id} value={doc.id}>
                <span className="flex items-center gap-2">
                  {doc.title}
                  <Badge variant="outline" className="text-[10px] ml-1">
                    {doc.origin === 'uploaded' ? 'Imported' : 'Created'}
                  </Badge>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1 min-h-[40px]"
            onClick={handleRun}
            disabled={!selectedId}
          >
            <ShieldCheck className="mr-2 h-4 w-4" />
            Run Validation
          </Button>
          <ImportDialog onImportSuccess={handleImportSuccess} />
        </div>
      </CardContent>
    </Card>
  );
}

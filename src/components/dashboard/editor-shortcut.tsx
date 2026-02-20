'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PenLine } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ImportDialog } from '@/components/import/import-dialog';
import { api } from '@/lib/utils/api-client';

interface DocSummary {
  id: string;
  title: string;
  status: string;
}

export function EditorShortcut() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    api.get<DocSummary[]>('/documents').then(({ data }) => {
      if (data && data.length > 0) {
        setDocs(data);
        setSelectedId(data[0].id);
      }
    });
  }, []);

  function handleOpen() {
    if (selectedId) {
      router.push(`/editor?doc=${selectedId}`);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <PenLine className="h-4 w-4 text-brand" />
          Editor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {docs.length > 0 ? (
          <>
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a document" />
              </SelectTrigger>
              <SelectContent>
                {docs.map((doc) => (
                  <SelectItem key={doc.id} value={doc.id}>
                    {doc.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 min-h-[48px]"
                onClick={handleOpen}
                disabled={!selectedId}
              >
                <PenLine className="mr-2 h-4 w-4" />
                Open Editor
              </Button>
              <ImportDialog
                onImportSuccess={(id) => router.push(`/editor?doc=${id}`)}
              />
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              No documents yet. Import a file to get started.
            </p>
            <ImportDialog
              onImportSuccess={(id) => router.push(`/editor?doc=${id}`)}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

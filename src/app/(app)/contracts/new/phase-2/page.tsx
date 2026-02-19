'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { api } from '@/lib/utils/api-client';
import { loadWizardData, saveWizardData, CONTRACT_WIZARD_STORAGE_KEY } from '@/lib/utils/wizard-persistence';

interface DocListItem {
  id: string;
  title: string;
}

export default function ContractWizardPhase2() {
  const router = useRouter();
  const [documentId, setDocumentId] = useState<string>('');
  const [documents, setDocuments] = useState<DocListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    if (saved.document_id) setDocumentId(saved.document_id as string);

    api.get<DocListItem[]>('/documents').then(({ data }) => {
      setDocuments(data ?? []);
      setLoading(false);
    });
  }, []);

  function handleNext() {
    const data = loadWizardData(CONTRACT_WIZARD_STORAGE_KEY);
    saveWizardData(CONTRACT_WIZARD_STORAGE_KEY, { ...data, document_id: documentId || null });
    router.push('/contracts/new/phase-3');
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Contract</h1>
        <p className="text-muted-foreground">Step 2 of 4: Link a document (optional)</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Link Document</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Optionally link an existing document to this contract. This enables AI clause
            extraction and redlining from the document content.
          </p>

          <div className="space-y-2">
            <Label>Document</Label>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading documents...</p>
            ) : (
              <Select value={documentId} onValueChange={setDocumentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a document (optional)..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No document</SelectItem>
                  {documents.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => router.push('/contracts/new/phase-1')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button onClick={handleNext}>
          Next
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

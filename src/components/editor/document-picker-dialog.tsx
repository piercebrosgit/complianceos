'use client';

import { useState, useEffect, useMemo } from 'react';
import { FileText, Search, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from '@/lib/utils/api-client';

interface DocumentItem {
  id: string;
  title: string;
  doc_type: string;
  status: string;
  updated_at: string;
}

const typeLabels: Record<string, string> = {
  business_report: 'Business Report',
  prd: 'PRD',
  book: 'Book',
  legal: 'Legal',
  research: 'Research',
  custom: 'Custom',
  policy: 'Policy',
  procedure: 'Procedure',
  standard: 'Standard',
  guideline: 'Guideline',
  contract: 'Contract',
  questionnaire: 'Questionnaire',
  risk_assessment: 'Risk Assessment',
  audit_report: 'Audit Report',
  compliance_report: 'Compliance Report',
};

interface DocumentPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (id: string) => void;
}

export function DocumentPickerDialog({ open, onOpenChange, onSelect }: DocumentPickerDialogProps) {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get<DocumentItem[]>('/documents').then(({ data }) => {
      if (data) setDocs(data);
      setLoading(false);
    });
  }, [open]);

  const filtered = useMemo(() => {
    if (!search.trim()) return docs;
    const q = search.toLowerCase();
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.doc_type.toLowerCase().includes(q)
    );
  }, [docs, search]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Open Document</DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            autoFocus
          />
        </div>

        <ScrollArea className="h-[360px] -mx-1 px-1">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">
                {search ? 'No documents match your search' : 'No documents found'}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((doc) => (
                <button
                  key={doc.id}
                  className="flex items-center gap-3 w-full rounded-md px-3 py-2.5 text-left hover:bg-accent transition-colors"
                  onClick={() => {
                    onSelect(doc.id);
                    onOpenChange(false);
                  }}
                >
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Updated {new Date(doc.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-[10px] shrink-0">
                    {typeLabels[doc.doc_type] ?? doc.doc_type}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

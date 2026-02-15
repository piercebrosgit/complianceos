'use client';

import { useState } from 'react';
import { Download, FileText, File, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { api } from '@/lib/utils/api-client';

interface ExportDialogProps {
  documentId: string;
  documentTitle: string;
}

const exportFormats = [
  {
    id: 'markdown' as const,
    label: 'Markdown',
    description: 'Plain text with formatting. Great for GitHub and docs.',
    icon: FileText,
    ext: '.md',
  },
  {
    id: 'pdf' as const,
    label: 'PDF',
    description: 'Portable document format. Best for sharing and printing.',
    icon: File,
    ext: '.pdf',
  },
  {
    id: 'docx' as const,
    label: 'Word Document',
    description: 'Microsoft Word format. Best for further editing.',
    icon: File,
    ext: '.docx',
  },
];

export function ExportDialog({ documentId, documentTitle }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(format: 'markdown' | 'pdf' | 'docx') {
    setExporting(format);
    setError(null);

    try {
      if (format === 'pdf' || format === 'docx') {
        // Binary formats — fetch directly and handle as blob
        const res = await fetch('/api/v1/export', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ document_id: documentId, format }),
        });

        if (!res.ok) {
          const json = await res.json().catch(() => null);
          setError(json?.error || `Export failed (${res.status})`);
          setExporting(null);
          return;
        }

        const blob = await res.blob();
        const ext = exportFormats.find((f) => f.id === format)?.ext || '.bin';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${documentTitle}${ext}`;
        a.click();
        URL.revokeObjectURL(url);
        setOpen(false);
      } else {
        // Markdown — use the api client as before
        const { data, error: apiError } = await api.post<{ content: string }>(
          '/export',
          { document_id: documentId, format }
        );

        if (apiError) {
          setError(apiError);
        } else if (data) {
          const blob = new Blob([data.content], { type: 'text/markdown' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${documentTitle}.md`;
          a.click();
          URL.revokeObjectURL(url);
          setOpen(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed. Please try again.');
    }
    setExporting(null);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export Document</DialogTitle>
          <DialogDescription>
            Choose a format to export &quot;{documentTitle}&quot;
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 mt-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          {exportFormats.map((format) => (
            <button
              key={format.id}
              onClick={() => handleExport(format.id)}
              disabled={exporting !== null}
              className="flex w-full items-center gap-4 rounded-lg border p-4 text-left transition-colors hover:bg-muted/50 disabled:opacity-50"
            >
              <format.icon className="h-8 w-8 text-muted-foreground" />
              <div className="flex-1">
                <p className="font-medium">{format.label}</p>
                <p className="text-sm text-muted-foreground">
                  {format.description}
                </p>
              </div>
              {exporting === format.id ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Download className="h-5 w-5 text-muted-foreground" />
              )}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

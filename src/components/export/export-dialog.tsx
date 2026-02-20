'use client';

import { useState } from 'react';
import { Download, FileText, File, Code, Loader2 } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { logger } from '@/lib/utils/logger';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type ExportFormat = 'markdown' | 'html' | 'text' | 'docx';

interface ExportDialogProps {
  documentId: string;
  documentTitle: string;
  editor: Editor | null;
  defaultFormat?: ExportFormat;
  compact?: boolean;
}

const exportFormats: {
  id: ExportFormat;
  label: string;
  description: string;
  icon: typeof FileText;
  ext: string;
}[] = [
  {
    id: 'markdown',
    label: 'Markdown',
    description: 'Plain text with formatting. Great for GitHub and docs.',
    icon: FileText,
    ext: '.md',
  },
  {
    id: 'html',
    label: 'HTML',
    description: 'Web-ready format with full styling support.',
    icon: Code,
    ext: '.html',
  },
  {
    id: 'text',
    label: 'Plain Text',
    description: 'Unformatted text. Universal compatibility.',
    icon: File,
    ext: '.txt',
  },
  {
    id: 'docx',
    label: 'Word Document',
    description: 'Microsoft Word format. Best for further editing.',
    icon: File,
    ext: '.docx',
  },
];

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportDialog({
  documentId,
  documentTitle,
  editor,
  defaultFormat,
  compact,
}: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(format: ExportFormat) {
    if (!editor && format !== 'docx') {
      setError('Editor not ready');
      return;
    }

    setExporting(format);
    setError(null);

    try {
      const fmt = exportFormats.find((f) => f.id === format);
      const filename = `${documentTitle}${fmt?.ext || '.bin'}`;

      switch (format) {
        case 'markdown': {
          if (!editor) { setError('Editor not ready'); setExporting(null); return; }
          const storage = editor.storage as unknown as Record<string, unknown>;
          const mdExt = storage.markdown as { getMarkdown?: () => string } | undefined;
          if (!mdExt?.getMarkdown) { setError('Markdown extension not loaded'); setExporting(null); return; }
          const md = mdExt.getMarkdown();
          downloadBlob(new Blob([md], { type: 'text/markdown' }), filename);
          logger.info('Document exported', { source: 'export', format, documentId, filename });
          setOpen(false);
          break;
        }
        case 'html': {
          if (!editor) { setError('Editor not ready'); setExporting(null); return; }
          const html = editor.getHTML();
          downloadBlob(new Blob([html], { type: 'text/html' }), filename);
          logger.info('Document exported', { source: 'export', format, documentId, filename });
          setOpen(false);
          break;
        }
        case 'text': {
          if (!editor) { setError('Editor not ready'); setExporting(null); return; }
          const text = editor.getText();
          downloadBlob(new Blob([text], { type: 'text/plain' }), filename);
          logger.info('Document exported', { source: 'export', format, documentId, filename });
          setOpen(false);
          break;
        }
        case 'docx': {
          const res = await fetch('/api/v1/export', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ document_id: documentId, format: 'docx' }),
          });

          if (!res.ok) {
            const json = await res.json().catch(() => null);
            logger.error('DOCX export failed', { source: 'export', documentId, status: res.status });
            setError(json?.error || `Export failed (${res.status})`);
            setExporting(null);
            return;
          }

          const blob = await res.blob();
          downloadBlob(blob, filename);
          logger.info('Document exported', { source: 'export', format: 'docx', documentId, filename });
          setOpen(false);
          break;
        }
      }
    } catch (err) {
      logger.error('Export exception', { source: 'export', format, documentId, error: err instanceof Error ? err.message : String(err) });
      setError(
        err instanceof Error ? err.message : 'Export failed. Please try again.'
      );
    }
    setExporting(null);
  }

  // If defaultFormat is set, sort it to the top
  const sortedFormats = defaultFormat
    ? [
        ...exportFormats.filter((f) => f.id === defaultFormat),
        ...exportFormats.filter((f) => f.id !== defaultFormat),
      ]
    : exportFormats;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {compact ? (
          <Button variant="ghost" size="icon" className="h-7 w-7" title="Export">
            <Download className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        )}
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
          {sortedFormats.map((format) => (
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

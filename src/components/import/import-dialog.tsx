'use client';

import { useState } from 'react';
import {
  Upload,
  Loader2,
  BarChart3,
  FileText,
  BookOpen,
  Scale,
  GraduationCap,
  Pencil,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Dropzone } from '@/components/shared/dropzone';
import { DOC_TYPES, type DocTypeId } from '@/lib/constants/doc-types';
import { cn } from '@/lib/utils';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  BarChart3,
  FileText,
  BookOpen,
  Scale,
  GraduationCap,
  Pencil,
};

interface ImportDialogProps {
  onImportSuccess?: (documentId: string) => void;
}

export function ImportDialog({ onImportSuccess }: ImportDialogProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detectingOutline, setDetectingOutline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<DocTypeId>('custom');

  async function handleImport(file: File) {
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('doc_type', selectedDocType);

    try {
      const res = await fetch('/api/v1/documents/import', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Import failed');
        setUploading(false);
        return;
      }

      const docId = json.data.id;
      const sectionCount = json.data.sectionCount ?? 0;

      // If only 1 section (no headings), trigger AI outline detection
      if (sectionCount === 1) {
        setUploading(false);
        setDetectingOutline(true);
        try {
          await fetch(`/api/v1/documents/${docId}/detect-outline`, {
            method: 'POST',
            credentials: 'same-origin',
          });
        } catch {
          // Outline detection is best-effort; navigate anyway
        }
        setDetectingOutline(false);
      }

      setOpen(false);
      setSelectedFile(null);
      setSelectedDocType('custom');
      onImportSuccess?.(docId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please try again.');
    }
    setUploading(false);
  }

  function handleFiles(files: File[]) {
    if (files.length > 0) {
      setSelectedFile(files[0]);
      setError(null);
      handleImport(files[0]);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setError(null);
          setSelectedFile(null);
          setSelectedDocType('custom');
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Upload className="h-4 w-4 mr-2" />
          Import
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import Document</DialogTitle>
          <DialogDescription>
            Upload a Markdown (.md) or text (.txt) file to import as a new document.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-4">
          {/* Doc type selector */}
          <div>
            <p className="text-sm font-medium mb-2">Document Type</p>
            <div className="grid grid-cols-2 gap-2">
              {DOC_TYPES.map((type) => {
                const Icon = iconMap[type.icon] || FileText;
                const isSelected = selectedDocType === type.id;
                return (
                  <button
                    key={type.id}
                    onClick={() => setSelectedDocType(type.id)}
                    disabled={uploading || detectingOutline}
                    className={cn(
                      'flex items-center gap-2 rounded-md border p-2 text-left text-sm transition-colors',
                      'hover:border-primary/50 hover:bg-muted/50',
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border',
                      (uploading || detectingOutline) && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                    <div className="min-w-0">
                      <p className={cn('text-xs font-medium truncate', isSelected && 'text-primary')}>
                        {type.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          {uploading || detectingOutline ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {detectingOutline
                  ? 'Detecting outline...'
                  : `Importing ${selectedFile?.name}...`}
              </p>
            </div>
          ) : (
            <Dropzone
              onFiles={handleFiles}
              accept=".md,.txt"
              multiple={false}
              maxSize={5 * 1024 * 1024}
              disabled={uploading}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

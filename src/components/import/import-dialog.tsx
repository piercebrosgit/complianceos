'use client';

import { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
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

interface ImportDialogProps {
  onImportSuccess?: (documentId: string) => void;
}

export function ImportDialog({ onImportSuccess }: ImportDialogProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detectingOutline, setDetectingOutline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  async function handleImport(file: File) {
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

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
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Upload className="h-4 w-4 mr-2" />
          Import
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import Document</DialogTitle>
          <DialogDescription>
            Upload a Markdown (.md) or text (.txt) file to import as a new document.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-3">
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

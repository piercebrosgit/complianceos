'use client';

import { useState, useEffect } from 'react';
import {
  Upload,
  Loader2,
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  BarChart3,
  MessageSquare,
  GitBranch,
  FileText,
  Check,
  SkipForward,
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
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  SENSITIVITY_LEVELS,
  SENSITIVITY_LABELS,
  type DocumentCategory,
  type SensitivityLevel,
} from '@/types/folder';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  ClipboardCheck,
  ShieldAlert,
  FileSignature,
  Building2,
  BarChart3,
  MessageSquare,
  GitBranch,
  FileText,
};

interface ClassificationSuggestion {
  doc_type: string;
  categories: string[];
  sub_category: string | null;
  sensitivity: string;
}

interface ImportDialogProps {
  onImportSuccess?: (documentId: string) => void;
  compact?: boolean;
}

export function ImportDialog({ onImportSuccess, compact }: ImportDialogProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detectingOutline, setDetectingOutline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<DocTypeId>('general');

  // Step 2: Classification
  const [step, setStep] = useState<1 | 2>(1);
  const [importedDocId, setImportedDocId] = useState<string | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [suggestion, setSuggestion] = useState<ClassificationSuggestion | null>(null);
  const [classDocType, setClassDocType] = useState<DocTypeId>('general');
  const [classCategories, setClassCategories] = useState<string[]>(['general']);
  const [classSensitivity, setClassSensitivity] = useState<SensitivityLevel>('internal');

  // When suggestion arrives, pre-populate
  useEffect(() => {
    if (suggestion) {
      if (DOC_TYPES.some((dt) => dt.id === suggestion.doc_type)) {
        setClassDocType(suggestion.doc_type as DocTypeId);
      }
      if (suggestion.categories.length > 0) {
        setClassCategories(suggestion.categories);
      }
      if (SENSITIVITY_LEVELS.includes(suggestion.sensitivity as SensitivityLevel)) {
        setClassSensitivity(suggestion.sensitivity as SensitivityLevel);
      }
    }
  }, [suggestion]);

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
          // Outline detection is best-effort; continue anyway
        }
        setDetectingOutline(false);
      }

      setUploading(false);
      setImportedDocId(docId);
      setStep(2);

      // Trigger AI classification in background
      setClassifying(true);
      try {
        const classRes = await fetch(`/api/v1/documents/${docId}/classify`, {
          method: 'POST',
          credentials: 'same-origin',
        });
        if (classRes.ok) {
          const classJson = await classRes.json();
          setSuggestion(classJson.data);
        }
      } catch {
        // Classification is best-effort
      }
      setClassifying(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please try again.');
      setUploading(false);
    }
  }

  function handleFiles(files: File[]) {
    if (files.length > 0) {
      setSelectedFile(files[0]);
      setError(null);
      handleImport(files[0]);
    }
  }

  async function handleConfirmClassification() {
    if (!importedDocId) return;

    try {
      await fetch(`/api/v1/documents/${importedDocId}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_type: classDocType,
        }),
      });

      // Update categories/sensitivity via a separate PATCH (new fields)
      await fetch(`/api/v1/documents/${importedDocId}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categories: classCategories,
          sensitivity: classSensitivity,
        }),
      });
    } catch {
      // Best-effort metadata save
    }

    resetAndClose(importedDocId);
  }

  function handleSkipClassification() {
    resetAndClose(importedDocId);
  }

  function resetAndClose(docId: string | null) {
    setOpen(false);
    setStep(1);
    setSelectedFile(null);
    setSelectedDocType('general');
    setImportedDocId(null);
    setSuggestion(null);
    setClassDocType('general');
    setClassCategories(['general']);
    setClassSensitivity('internal');
    setClassifying(false);
    if (docId) onImportSuccess?.(docId);
  }

  function toggleCategory(cat: string) {
    setClassCategories((prev) => {
      if (prev.includes(cat)) {
        const next = prev.filter((c) => c !== cat);
        return next.length === 0 ? ['general'] : next;
      }
      return [...prev, cat];
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          resetAndClose(null);
        } else {
          setOpen(true);
        }
      }}
    >
      <DialogTrigger asChild>
        {compact ? (
          <Button variant="ghost" size="icon" className="h-7 w-7" title="Import">
            <Upload className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? 'Import Document' : 'Classify Document'}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? 'Upload a Markdown (.md), text (.txt), or Word (.docx) file to import as a new document.'
              : 'Review the AI-suggested classification or adjust manually.'}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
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
                accept=".md,.txt,.docx"
                multiple={false}
                maxSize={5 * 1024 * 1024}
                disabled={uploading}
              />
            )}
          </div>
        )}

        {step === 2 && (
          <div className="mt-4 space-y-4">
            {classifying && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing document with AI...
              </div>
            )}

            {/* Doc type override */}
            <div>
              <p className="text-sm font-medium mb-2">Document Type</p>
              <div className="grid grid-cols-2 gap-2">
                {DOC_TYPES.map((type) => {
                  const Icon = iconMap[type.icon] || FileText;
                  const isSelected = classDocType === type.id;
                  return (
                    <button
                      key={type.id}
                      onClick={() => setClassDocType(type.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-md border p-2 text-left text-sm transition-colors',
                        'hover:border-primary/50 hover:bg-muted/50',
                        isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-border'
                      )}
                    >
                      <Icon className={cn('h-4 w-4 shrink-0', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                      <p className={cn('text-xs font-medium truncate', isSelected && 'text-primary')}>
                        {type.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categories multi-select */}
            <div>
              <p className="text-sm font-medium mb-2">Categories</p>
              <div className="flex flex-wrap gap-2">
                {DOCUMENT_CATEGORIES.map((cat) => {
                  const isSelected = classCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        isSelected
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:bg-muted'
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                      {DOCUMENT_CATEGORY_LABELS[cat as DocumentCategory]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sensitivity */}
            <div>
              <p className="text-sm font-medium mb-2">Sensitivity</p>
              <div className="flex flex-wrap gap-2">
                {SENSITIVITY_LEVELS.map((level) => (
                  <button
                    key={level}
                    onClick={() => setClassSensitivity(level)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      classSensitivity === level
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    )}
                  >
                    {SENSITIVITY_LABELS[level]}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkipClassification}
              >
                <SkipForward className="h-4 w-4 mr-1" />
                Skip
              </Button>
              <Button size="sm" onClick={handleConfirmClassification}>
                <Check className="h-4 w-4 mr-1" />
                Confirm
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

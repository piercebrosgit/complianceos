'use client';

import { useCallback, useState, type DragEvent } from 'react';
import { Upload } from 'lucide-react';

interface DropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  maxSize?: number;
  multiple?: boolean;
  disabled?: boolean;
}

export function Dropzone({
  onFiles,
  accept = '.pdf,.doc,.docx,.txt,.md,.csv,.json',
  maxSize = 50 * 1024 * 1024, // 50MB
  multiple = true,
  disabled = false,
}: DropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateFiles = useCallback(
    (files: File[]) => {
      const acceptedExts = accept.split(',').map((e) => e.trim().toLowerCase());
      const validFiles: File[] = [];

      for (const file of files) {
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        if (!acceptedExts.includes(ext)) {
          setError(`File type ${ext} is not supported`);
          continue;
        }
        if (file.size > maxSize) {
          setError(`File ${file.name} exceeds ${Math.round(maxSize / 1024 / 1024)}MB limit`);
          continue;
        }
        validFiles.push(file);
      }

      return validFiles;
    },
    [accept, maxSize]
  );

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      setError(null);
      if (disabled) return;

      const files = Array.from(e.dataTransfer.files);
      const valid = validateFiles(multiple ? files : files.slice(0, 1));
      if (valid.length > 0) onFiles(valid);
    },
    [disabled, multiple, onFiles, validateFiles]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      const files = Array.from(e.target.files || []);
      const valid = validateFiles(files);
      if (valid.length > 0) onFiles(valid);
      e.target.value = '';
    },
    [onFiles, validateFiles]
  );

  return (
    <div>
      <label
        className={`flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-6 transition-colors ${
          isDragOver
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
            : 'border-muted-foreground/25 hover:border-muted-foreground/50'
        } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        <Upload className="h-8 w-8 text-muted-foreground" />
        <div className="text-center">
          <p className="text-sm font-medium">
            Drop files here or click to browse
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Supported: PDF, DOC, DOCX, TXT, MD, CSV, JSON (max{' '}
            {Math.round(maxSize / 1024 / 1024)}MB)
          </p>
        </div>
        <input
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          disabled={disabled}
        />
      </label>
      {error && (
        <p className="mt-2 text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}

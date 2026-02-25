'use client'

import { useState } from 'react'
import { Dropzone } from '@/components/shared/dropzone'
import { Badge } from '@/components/ui/badge'
import { X, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface UploadedDoc {
  id: string
  name: string
  type: string
}

interface OnboardingUploadZoneProps {
  stepKey: string
  docTypes: string[]
  uploadedDocs: UploadedDoc[]
  onDocUploaded: (stepKey: string, doc: UploadedDoc) => void
  onDocRemoved: (stepKey: string, docId: string) => void
}

export function OnboardingUploadZone({
  stepKey,
  docTypes,
  uploadedDocs,
  onDocUploaded,
  onDocRemoved,
}: OnboardingUploadZoneProps) {
  const [uploading, setUploading] = useState(false)

  const handleFiles = async (files: File[]) => {
    setUploading(true)
    try {
      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)

        const isQuestionnaire =
          (file.name.endsWith('.csv') || file.name.endsWith('.xlsx')) &&
          docTypes.includes('questionnaire')

        const endpoint = isQuestionnaire
          ? '/api/v1/questionnaires/import'
          : '/api/v1/documents/import'

        const res = await fetch(endpoint, {
          method: 'POST',
          body: formData,
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Upload failed' }))
          toast.error(err.error || `Failed to upload ${file.name}`)
          continue
        }

        const data = await res.json()
        const docId = data.data?.id || data.id
        if (docId) {
          onDocUploaded(stepKey, {
            id: docId,
            name: file.name,
            type: docTypes[0] || 'document',
          })
          toast.success(`Uploaded ${file.name}`)
        }
      }
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        {uploading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 rounded-lg">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        <Dropzone
          onFiles={handleFiles}
          accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,.xlsx"
          disabled={uploading}
        />
      </div>

      {uploadedDocs.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground font-medium">
            Uploaded ({uploadedDocs.length})
          </p>
          {uploadedDocs.map(doc => (
            <div
              key={doc.id}
              className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
            >
              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="flex-1 truncate">{doc.name}</span>
              <Badge variant="secondary" className="text-xs">
                {doc.type}
              </Badge>
              <button
                onClick={() => onDocRemoved(stepKey, doc.id)}
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

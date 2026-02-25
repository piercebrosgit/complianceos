'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ChevronDown,
  ChevronUp,
  FileEdit,
  FilePlus,
  Loader2,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { buildDiffLines, ROW_COLORS, escape } from '@/lib/utils/diff-utils'
import type { SectionEdit } from '@/lib/grc/ai/generate-policy-edits'

interface EditPreviewPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string
  documentTitle: string
  edits: SectionEdit[]
  summary: string
}

function DiffPreview({ original, proposed }: { original: string; proposed: string }) {
  const lines = useMemo(
    () => buildDiffLines(original || '', proposed),
    [original, proposed]
  )

  return (
    <div className="rounded-md border overflow-hidden text-xs font-mono">
      <div className="max-h-60 overflow-y-auto">
        {lines.map((line, i) => (
          <div key={i} className="flex">
            <div className={`w-1/2 px-2 py-0.5 ${ROW_COLORS[line.type].left}`}>
              {line.leftNum != null && (
                <span className="text-muted-foreground/40 select-none mr-2 inline-block w-5 text-right">
                  {line.leftNum}
                </span>
              )}
              {line.leftHtml ? (
                <span dangerouslySetInnerHTML={{ __html: line.leftHtml }} />
              ) : (
                <span>{line.leftText}</span>
              )}
            </div>
            <div className={`w-1/2 px-2 py-0.5 border-l ${ROW_COLORS[line.type].right}`}>
              {line.rightNum != null && (
                <span className="text-muted-foreground/40 select-none mr-2 inline-block w-5 text-right">
                  {line.rightNum}
                </span>
              )}
              {line.rightHtml ? (
                <span dangerouslySetInnerHTML={{ __html: line.rightHtml }} />
              ) : (
                <span>{line.rightText}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function EditCard({ edit }: { edit: SectionEdit }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center gap-2">
        {edit.edit_type === 'add_section' ? (
          <FilePlus className="h-4 w-4 text-green-500" />
        ) : (
          <FileEdit className="h-4 w-4 text-blue-500" />
        )}
        <span className="font-medium text-sm">{edit.section_title}</span>
        <Badge
          variant="outline"
          className={`text-[10px] ${
            edit.edit_type === 'add_section'
              ? 'bg-green-500/10 text-green-600 dark:text-green-400'
              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
          }`}
        >
          {edit.edit_type === 'add_section' ? 'New Section' : 'Modified'}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground">{edit.rationale}</p>

      <div className="flex flex-wrap gap-1">
        {edit.requirements_addressed.map(req => (
          <Badge key={req} variant="secondary" className="text-[10px] font-mono">
            {req}
          </Badge>
        ))}
      </div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        {expanded ? 'Hide diff' : 'Show diff'}
      </button>

      {expanded && (
        <DiffPreview
          original={edit.original_content || ''}
          proposed={edit.proposed_content}
        />
      )}
    </div>
  )
}

export function EditPreviewPanel({
  open,
  onOpenChange,
  documentId,
  documentTitle,
  edits,
  summary,
}: EditPreviewPanelProps) {
  const router = useRouter()
  const [applying, setApplying] = useState(false)

  const handleApply = async () => {
    setApplying(true)
    try {
      const res = await fetch('/api/v1/compliance/gaps/apply-edits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, edits }),
      })
      if (res.ok) {
        const data = await res.json()
        toast.success(`Applied ${data.data.applied_count} edit(s)`)
        onOpenChange(false)
        router.push(`/editor?doc=${documentId}&review_edits=true`)
      } else {
        const err = await res.json()
        toast.error(err.error || 'Failed to apply edits')
      }
    } catch {
      toast.error('Failed to apply edits')
    } finally {
      setApplying(false)
    }
  }

  const newSections = edits.filter(e => e.edit_type === 'add_section').length
  const modifiedSections = edits.filter(e => e.edit_type === 'modify_section').length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AI-Proposed Policy Edits</DialogTitle>
          <DialogDescription>{summary}</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2 text-xs">
          {modifiedSections > 0 && (
            <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400">
              {modifiedSections} section{modifiedSections !== 1 ? 's' : ''} modified
            </Badge>
          )}
          {newSections > 0 && (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400">
              {newSections} new section{newSections !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>

        <div className="space-y-3">
          {edits.map((edit, i) => (
            <EditCard key={i} edit={edit} />
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleApply} disabled={applying}>
            {applying ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Check className="h-4 w-4 mr-2" />
            )}
            {applying ? 'Applying...' : 'Apply & Open in Editor'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

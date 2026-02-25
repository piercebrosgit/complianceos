'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Check,
  X,
  CheckCheck,
  FileEdit,
  FilePlus,
  Loader2,
  ChevronDown,
  ChevronUp,
  Shield,
} from 'lucide-react'
import { toast } from 'sonner'
import { useEditorStore } from '@/lib/stores/editor-store'
import { buildDiffLines, ROW_COLORS } from '@/lib/utils/diff-utils'

interface PendingEdit {
  section_id: string
  section_title: string
  pending_version_id: string
  active_version_id: string | null
  active_content: string | null
  pending_content: string
  context: {
    type?: string
    requirements_addressed?: string[]
    rationale?: string
  } | null
}

export function ComplianceEditReviewerWidget({ documentId }: { documentId: string }) {
  const [edits, setEdits] = useState<PendingEdit[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewed, setReviewed] = useState<Set<string>>(new Set())
  const [expandedDiff, setExpandedDiff] = useState<string | null>(null)
  const [activating, setActivating] = useState(false)

  const reviewEdits = useEditorStore((s) => s.reviewEdits)

  const fetchPendingEdits = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/documents/${documentId}/pending-edits`)
      if (!res.ok) return

      const data = await res.json()
      const pending: PendingEdit[] = data.data?.edits || []
      setEdits(pending)
      setReviewed(new Set())
    } catch {
      // non-blocking
    } finally {
      setLoading(false)
    }
  }, [documentId])

  useEffect(() => {
    fetchPendingEdits()
  }, [fetchPendingEdits])

  // Re-fetch when new edits are applied from chat
  useEffect(() => {
    if (reviewEdits) {
      fetchPendingEdits()
      useEditorStore.getState().setReviewEdits(false)
    }
  }, [reviewEdits, fetchPendingEdits])

  const handleAccept = async (edit: PendingEdit) => {
    try {
      // Set active_version_id = pending_version_id, clear pending
      const res = await fetch(`/api/v1/documents/${documentId}/sections/${edit.section_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          active_version_id: edit.pending_version_id,
          pending_version_id: null,
        }),
      })
      if (res.ok) {
        const next = new Set([...reviewed, edit.section_id])
        setReviewed(next)
        toast.success(`Accepted changes to "${edit.section_title}"`)
        // Refresh document data so header timestamp/status updates
        useEditorStore.getState().triggerRefresh()
        // If all edits are now reviewed, clear diff view
        if (edits.length > 0 && edits.every(e => next.has(e.section_id))) {
          useEditorStore.getState().setPendingEditDiffs(null)
        }
      } else {
        toast.error('Failed to accept edit')
      }
    } catch {
      toast.error('Failed to accept edit')
    }
  }

  const handleReject = async (edit: PendingEdit) => {
    try {
      // Clear pending_version_id
      const res = await fetch(`/api/v1/documents/${documentId}/sections/${edit.section_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pending_version_id: null,
        }),
      })
      if (res.ok) {
        const next = new Set([...reviewed, edit.section_id])
        setReviewed(next)
        toast.success(`Rejected changes to "${edit.section_title}"`)
        // Refresh document data so header timestamp updates
        useEditorStore.getState().triggerRefresh()
        // If all edits are now reviewed, clear diff view
        if (edits.length > 0 && edits.every(e => next.has(e.section_id))) {
          useEditorStore.getState().setPendingEditDiffs(null)
        }
      } else {
        toast.error('Failed to reject edit')
      }
    } catch {
      toast.error('Failed to reject edit')
    }
  }

  const handleAcceptAll = async () => {
    const unreviewedEdits = edits.filter(e => !reviewed.has(e.section_id))
    for (const edit of unreviewedEdits) {
      await handleAccept(edit)
    }
  }

  const handleActivatePolicy = async () => {
    setActivating(true)
    try {
      const res = await fetch(`/api/v1/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      })
      if (res.ok) {
        toast.success('Policy activated — compliance gaps will resolve')
        useEditorStore.getState().setPendingEditDiffs(null)
        useEditorStore.getState().triggerRefresh()
      } else {
        toast.error('Failed to activate policy')
      }
    } catch {
      toast.error('Failed to activate policy')
    } finally {
      setActivating(false)
    }
  }

  const unreviewedCount = edits.filter(e => !reviewed.has(e.section_id)).length
  const allReviewed = edits.length > 0 && unreviewedCount === 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading pending edits...
      </div>
    )
  }

  if (edits.length === 0) {
    return (
      <div className="p-4 text-center text-sm text-muted-foreground">
        <Shield className="h-8 w-8 mx-auto mb-2 opacity-40" />
        <p>No pending compliance edits.</p>
      </div>
    )
  }

  return (
    <div className="p-3 space-y-3 text-sm overflow-y-auto h-full">
      {/* Progress header */}
      <div className="flex items-center justify-between">
        <span className="font-medium">
          {edits.length - unreviewedCount} of {edits.length} edits reviewed
        </span>
        {unreviewedCount > 0 && (
          <Button size="sm" variant="outline" onClick={handleAcceptAll}>
            <CheckCheck className="h-3.5 w-3.5 mr-1" />
            Accept All
          </Button>
        )}
      </div>

      {/* Edit cards */}
      {edits.map(edit => {
        const isReviewed = reviewed.has(edit.section_id)
        const isExpanded = expandedDiff === edit.section_id

        return (
          <Card key={edit.section_id} className={isReviewed ? 'opacity-50' : ''}>
            <CardContent className="p-3 space-y-2">
              <div className="flex items-center gap-2">
                {edit.active_content ? (
                  <FileEdit className="h-3.5 w-3.5 text-blue-500" />
                ) : (
                  <FilePlus className="h-3.5 w-3.5 text-green-500" />
                )}
                <span className="font-medium text-xs">{edit.section_title}</span>
                {isReviewed && (
                  <Badge variant="secondary" className="text-[10px]">Reviewed</Badge>
                )}
              </div>

              {edit.context?.rationale && (
                <p className="text-xs text-muted-foreground">{edit.context.rationale}</p>
              )}

              {edit.context?.requirements_addressed && edit.context.requirements_addressed.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {edit.context.requirements_addressed.map(req => (
                    <Badge key={req} variant="outline" className="text-[9px] font-mono">{req}</Badge>
                  ))}
                </div>
              )}

              {/* Diff toggle */}
              <button
                onClick={() => setExpandedDiff(isExpanded ? null : edit.section_id)}
                className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
              >
                {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {isExpanded ? 'Hide' : 'Show'} diff
              </button>

              {isExpanded && (
                <MiniDiff
                  original={edit.active_content || ''}
                  proposed={edit.pending_content}
                />
              )}

              {/* Accept/Reject buttons */}
              {!isReviewed && (
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="default"
                    className="h-7 text-xs"
                    onClick={() => handleAccept(edit)}
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() => handleReject(edit)}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Reject
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}

      {/* Activate policy button */}
      {allReviewed && (
        <Button
          className="w-full bg-green-600 hover:bg-green-700 text-white"
          onClick={handleActivatePolicy}
          disabled={activating}
        >
          {activating ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Shield className="h-4 w-4 mr-2" />
          )}
          {activating ? 'Activating...' : 'Activate Policy'}
        </Button>
      )}
    </div>
  )
}

function MiniDiff({ original, proposed }: { original: string; proposed: string }) {
  const lines = buildDiffLines(original, proposed)
  // Show max 20 lines for compactness
  const displayLines = lines.slice(0, 40)
  const hasMore = lines.length > 40

  return (
    <div className="rounded border overflow-hidden text-[10px] font-mono leading-tight">
      <div className="max-h-40 overflow-y-auto">
        {displayLines.map((line, i) => (
          <div key={i} className="flex">
            <div className={`w-1/2 px-1 py-px truncate ${ROW_COLORS[line.type].left}`}>
              {line.leftText}
            </div>
            <div className={`w-1/2 px-1 py-px truncate border-l ${ROW_COLORS[line.type].right}`}>
              {line.rightText}
            </div>
          </div>
        ))}
        {hasMore && (
          <div className="text-center py-1 text-muted-foreground">
            ... {lines.length - 40} more lines
          </div>
        )}
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Loader2, Plus } from 'lucide-react'
import { POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates'
import { toast } from 'sonner'

interface CreatePolicyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pre-select a policy domain (e.g. from gap recommendations) */
  defaultDomain?: string
}

export function CreatePolicyDialog({
  open,
  onOpenChange,
  defaultDomain,
}: CreatePolicyDialogProps) {
  const router = useRouter()
  const [domain, setDomain] = useState(defaultDomain ?? '')
  const [titleOverride, setTitleOverride] = useState('')
  const [creating, setCreating] = useState(false)

  const selectedTemplate = POLICY_TEMPLATES.find((t) => t.domain === domain)
  const title = titleOverride || selectedTemplate?.display_name || ''

  // Reset state when dialog opens with a new default domain
  function handleOpenChange(next: boolean) {
    if (next) {
      setDomain(defaultDomain ?? '')
      setTitleOverride('')
      setCreating(false)
    }
    onOpenChange(next)
  }

  async function handleCreate() {
    if (!domain) {
      toast.error('Please select a policy domain.')
      return
    }
    setCreating(true)

    try {
      // Step 1: Create the document
      const createRes = await fetch('/api/v1/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          policy_domain: domain,
        }),
      })
      if (!createRes.ok) {
        const err = await createRes.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to create document')
      }
      const { data } = await createRes.json()
      const docId = data?.id
      if (!docId) throw new Error('No document ID returned')

      // Step 2: Trigger AI generation (fire-and-forget like onboarding)
      fetch(`/api/v1/documents/${docId}/generate`, { method: 'POST' }).catch(
        () => {}
      )

      toast.success('Policy created — generating content...')
      onOpenChange(false)
      router.push(`/editor?doc=${docId}`)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create policy'
      )
    } finally {
      setCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Policy</DialogTitle>
          <DialogDescription>
            Select a policy domain and we'll generate a full draft using AI.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="policy-domain">Policy Domain</Label>
            <Select value={domain} onValueChange={setDomain}>
              <SelectTrigger id="policy-domain">
                <SelectValue placeholder="Select a domain..." />
              </SelectTrigger>
              <SelectContent>
                {POLICY_TEMPLATES.map((t) => (
                  <SelectItem key={t.domain} value={t.domain}>
                    {t.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedTemplate && (
              <p className="text-xs text-muted-foreground">
                {selectedTemplate.description}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="policy-title">
              Title{' '}
              <span className="text-muted-foreground font-normal">
                (optional override)
              </span>
            </Label>
            <Input
              id="policy-title"
              placeholder={selectedTemplate?.display_name || 'Policy title...'}
              value={titleOverride}
              onChange={(e) => setTitleOverride(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={creating}
          >
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={creating || !domain}>
            {creating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {creating ? 'Creating...' : 'Create Policy'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

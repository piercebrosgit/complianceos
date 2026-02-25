'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import type { OnboardingProfile } from '../types'
import { POLICY_DOMAINS, PRESETS, STEP_DOC_TYPES } from '../constants'
import { SectionHeading } from '../helpers'
import { OnboardingUploadZone } from '../onboarding-upload-zone'

interface UploadedDoc {
  id: string
  name: string
  type: string
}

interface StepPoliciesProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
  creating: boolean
  createProgress: { done: number; total: number }
  uploadedDocs: UploadedDoc[]
  onDocUploaded: (stepKey: string, doc: UploadedDoc) => void
  onDocRemoved: (stepKey: string, docId: string) => void
}

export function StepPolicies({
  profile,
  update,
  creating,
  createProgress,
  uploadedDocs,
  onDocUploaded,
  onDocRemoved,
}: StepPoliciesProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        Policy Selection
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Select which policy documents to generate. Use presets for quick selection.
      </p>

      {/* Presets */}
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(PRESETS).map(([key, preset]) => (
          <Button
            key={key}
            variant="outline"
            size="sm"
            onClick={() => update('selectedDomains', [...preset.domains])}
            className="text-sm"
          >
            {preset.label}
            <span className="ml-1 text-muted-foreground text-xs">
              ({preset.description})
            </span>
          </Button>
        ))}
      </div>

      {/* Domain checkboxes */}
      <div className="grid grid-cols-1 gap-1">
        {POLICY_DOMAINS.map(domain => {
          const isSelected = profile.selectedDomains.includes(domain.key)
          return (
            <label
              key={domain.key}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors',
                isSelected
                  ? 'bg-primary/10 text-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => {
                  const domains = isSelected
                    ? profile.selectedDomains.filter(d => d !== domain.key)
                    : [...profile.selectedDomains, domain.key]
                  update('selectedDomains', domains)
                }}
              />
              <span className="flex-1">{domain.label}</span>
              {domain.iso && (
                <Badge variant="secondary">{domain.iso}</Badge>
              )}
            </label>
          )
        })}
      </div>

      <div className="mt-4 text-sm text-muted-foreground">
        {profile.selectedDomains.length} domain
        {profile.selectedDomains.length !== 1 ? 's' : ''} selected
      </div>

      {/* Progress bar while creating */}
      {creating && (
        <div className="mt-4 space-y-2">
          <div className="text-sm text-muted-foreground">
            Creating documents... {createProgress.done}/{createProgress.total}
          </div>
          <Progress
            value={
              createProgress.total > 0
                ? (createProgress.done / createProgress.total) * 100
                : 0
            }
          />
        </div>
      )}

      <SectionHeading>Upload Existing Policies</SectionHeading>
      <p className="text-xs text-muted-foreground">
        Upload existing policy documents to include in gap analysis.
      </p>
      <OnboardingUploadZone
        stepKey="step8"
        docTypes={STEP_DOC_TYPES[8]}
        uploadedDocs={uploadedDocs}
        onDocUploaded={onDocUploaded}
        onDocRemoved={onDocRemoved}
      />
    </div>
  )
}

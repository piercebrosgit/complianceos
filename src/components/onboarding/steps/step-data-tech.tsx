'use client'

import { Label } from '@/components/ui/label'
import type { OnboardingProfile } from '../types'
import {
  DATA_TYPES,
  CLOUD_PROVIDERS,
  SENSITIVE_DATA_VOLUMES,
  INFRASTRUCTURE_TYPES,
  STEP_DOC_TYPES,
} from '../constants'
import {
  CheckboxGroup,
  SwitchField,
  LabelledSelect,
  LabelledTextarea,
  SectionHeading,
} from '../helpers'
import { OnboardingUploadZone } from '../onboarding-upload-zone'

interface UploadedDoc {
  id: string
  name: string
  type: string
}

interface StepDataTechProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
  uploadedDocs: UploadedDoc[]
  onDocUploaded: (stepKey: string, doc: UploadedDoc) => void
  onDocRemoved: (stepKey: string, docId: string) => void
}

export function StepDataTech({
  profile,
  update,
  uploadedDocs,
  onDocUploaded,
  onDocRemoved,
}: StepDataTechProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        Data & Technology
      </h2>
      <div className="space-y-1.5">
        <Label>Data Types Handled</Label>
        <CheckboxGroup
          options={DATA_TYPES}
          selected={profile.dataTypes}
          onChange={v => update('dataTypes', v)}
        />
      </div>
      <SwitchField
        label="Existing data classification scheme?"
        value={profile.hasClassificationScheme}
        onChange={v => update('hasClassificationScheme', v)}
      />
      <LabelledSelect
        label="Sensitive Data Volume"
        options={SENSITIVE_DATA_VOLUMES}
        value={profile.sensitiveDataVolume}
        onValueChange={v => update('sensitiveDataVolume', v)}
      />
      <LabelledTextarea
        label="Data Retention Requirements"
        value={profile.retentionRequirements}
        onChange={e => update('retentionRequirements', e.target.value)}
        rows={2}
        placeholder="Any specific retention periods required by regulation?"
      />
      <LabelledSelect
        label="Infrastructure Type"
        options={INFRASTRUCTURE_TYPES}
        value={profile.infrastructureType}
        onValueChange={v => update('infrastructureType', v)}
      />
      {(profile.infrastructureType === 'cloud' ||
        profile.infrastructureType === 'hybrid') && (
        <div className="space-y-1.5">
          <Label>Cloud Providers</Label>
          <CheckboxGroup
            options={CLOUD_PROVIDERS}
            selected={profile.cloudProviders}
            onChange={v => update('cloudProviders', v)}
          />
        </div>
      )}
      <div className="space-y-3">
        <SwitchField
          label="Encryption at rest & in transit?"
          value={profile.hasEncryption}
          onChange={v => update('hasEncryption', v)}
        />
        <SwitchField
          label="SIEM or centralized logging?"
          value={profile.hasSIEM}
          onChange={v => update('hasSIEM', v)}
        />
        <SwitchField
          label="Network segmentation?"
          value={profile.hasSegmentation}
          onChange={v => update('hasSegmentation', v)}
        />
        <SwitchField
          label="Mobile device management?"
          value={profile.hasMobileDevices}
          onChange={v => update('hasMobileDevices', v)}
        />
        <SwitchField
          label="IoT devices?"
          value={profile.hasIoT}
          onChange={v => update('hasIoT', v)}
        />
      </div>

      <SectionHeading>Upload Technical Documents</SectionHeading>
      <p className="text-xs text-muted-foreground">
        Architecture diagrams, scan results, or technical documentation.
      </p>
      <OnboardingUploadZone
        stepKey="step4"
        docTypes={STEP_DOC_TYPES[4]}
        uploadedDocs={uploadedDocs}
        onDocUploaded={onDocUploaded}
        onDocRemoved={onDocRemoved}
      />
    </div>
  )
}

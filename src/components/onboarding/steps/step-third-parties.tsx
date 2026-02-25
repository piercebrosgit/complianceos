'use client'

import type { OnboardingProfile } from '../types'
import { VENDOR_COUNTS, STEP_DOC_TYPES } from '../constants'
import { SwitchField, LabelledSelect, LabelledTextarea, SectionHeading } from '../helpers'
import { OnboardingUploadZone } from '../onboarding-upload-zone'

interface UploadedDoc {
  id: string
  name: string
  type: string
}

interface StepThirdPartiesProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
  uploadedDocs: UploadedDoc[]
  onDocUploaded: (stepKey: string, doc: UploadedDoc) => void
  onDocRemoved: (stepKey: string, docId: string) => void
}

export function StepThirdParties({
  profile,
  update,
  uploadedDocs,
  onDocUploaded,
  onDocRemoved,
}: StepThirdPartiesProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        Third Parties & Vendors
      </h2>
      <SwitchField
        label="Use third-party data processors?"
        value={profile.usesThirdPartyProcessors}
        onChange={v => update('usesThirdPartyProcessors', v)}
      />
      <LabelledSelect
        label="Number of Vendors/Suppliers"
        options={VENDOR_COUNTS}
        value={profile.vendorCount}
        onValueChange={v => update('vendorCount', v)}
      />
      <SwitchField
        label="Vendor security assessment process?"
        value={profile.hasVendorAssessment}
        onChange={v => update('hasVendorAssessment', v)}
      />
      <LabelledTextarea
        label="Critical Vendors"
        value={profile.criticalVendors}
        onChange={e => update('criticalVendors', e.target.value)}
        rows={3}
        placeholder="List your most critical vendors/suppliers..."
      />

      <SectionHeading>Upload Vendor Documents</SectionHeading>
      <p className="text-xs text-muted-foreground">
        Contracts, vendor assessments, completed questionnaires.
      </p>
      <OnboardingUploadZone
        stepKey="step6"
        docTypes={STEP_DOC_TYPES[6]}
        uploadedDocs={uploadedDocs}
        onDocUploaded={onDocUploaded}
        onDocRemoved={onDocRemoved}
      />
    </div>
  )
}

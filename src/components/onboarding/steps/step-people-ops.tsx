'use client'

import type { OnboardingProfile } from '../types'
import { RISK_FREQUENCIES, STEP_DOC_TYPES } from '../constants'
import {
  SwitchField,
  LabelledInput,
  LabelledSelect,
  SectionHeading,
} from '../helpers'
import { OnboardingUploadZone } from '../onboarding-upload-zone'

interface UploadedDoc {
  id: string
  name: string
  type: string
}

interface StepPeopleOpsProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
  uploadedDocs: UploadedDoc[]
  onDocUploaded: (stepKey: string, doc: UploadedDoc) => void
  onDocRemoved: (stepKey: string, docId: string) => void
}

export function StepPeopleOps({
  profile,
  update,
  uploadedDocs,
  onDocUploaded,
  onDocRemoved,
}: StepPeopleOpsProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        People & Operations
      </h2>

      <SectionHeading>Security Organization</SectionHeading>
      <SwitchField
        label="CISO or equivalent?"
        value={profile.hasCISO}
        onChange={v => update('hasCISO', v)}
      />
      <LabelledInput
        label="Security Team Size"
        value={profile.securityTeamSize}
        onChange={e => update('securityTeamSize', e.target.value)}
        placeholder="e.g., 3 dedicated, 5 shared"
      />
      <SwitchField
        label="Data Protection Officer?"
        value={profile.hasDPO}
        onChange={v => update('hasDPO', v)}
      />
      <SwitchField
        label="Security Governance Committee?"
        value={profile.hasGovernanceCommittee}
        onChange={v => update('hasGovernanceCommittee', v)}
      />
      <LabelledInput
        label="Reporting Structure"
        value={profile.reportingStructure}
        onChange={e => update('reportingStructure', e.target.value)}
        placeholder="e.g., CISO reports to CTO"
      />

      <SectionHeading>Facilities</SectionHeading>
      <LabelledInput
        label="Facility Types"
        value={profile.facilityTypes}
        onChange={e => update('facilityTypes', e.target.value)}
        placeholder="e.g., Office, Data Center, Warehouse"
      />
      <SwitchField
        label="Physical access controls?"
        value={profile.hasPhysicalAccess}
        onChange={v => update('hasPhysicalAccess', v)}
      />

      <SectionHeading>Business Continuity</SectionHeading>
      <SwitchField
        label="Business Continuity Plan?"
        value={profile.hasBCP}
        onChange={v => update('hasBCP', v)}
      />
      <SwitchField
        label="Disaster Recovery Plan?"
        value={profile.hasDRP}
        onChange={v => update('hasDRP', v)}
      />
      <LabelledInput
        label="RTO/RPO Targets"
        value={profile.rtoRpo}
        onChange={e => update('rtoRpo', e.target.value)}
        placeholder="e.g., RTO: 4 hours, RPO: 1 hour"
      />

      <SectionHeading>HR & Compliance</SectionHeading>
      <div className="space-y-3">
        <SwitchField
          label="Incident response plan?"
          value={profile.hasIncidentResponse}
          onChange={v => update('hasIncidentResponse', v)}
        />
        <SwitchField
          label="Security awareness training?"
          value={profile.hasSecurityTraining}
          onChange={v => update('hasSecurityTraining', v)}
        />
        <SwitchField
          label="Background checks?"
          value={profile.hasBackgroundChecks}
          onChange={v => update('hasBackgroundChecks', v)}
        />
        <SwitchField
          label="Acceptable use policy?"
          value={profile.hasAcceptableUse}
          onChange={v => update('hasAcceptableUse', v)}
        />
        <SwitchField
          label="NDA process?"
          value={profile.hasNDA}
          onChange={v => update('hasNDA', v)}
        />
      </div>

      <SectionHeading>Risk Management</SectionHeading>
      <SwitchField
        label="Risk register?"
        value={profile.hasRiskRegister}
        onChange={v => update('hasRiskRegister', v)}
      />
      <LabelledSelect
        label="Risk Assessment Frequency"
        options={RISK_FREQUENCIES}
        value={profile.riskAssessmentFrequency}
        onValueChange={v => update('riskAssessmentFrequency', v)}
      />

      <SectionHeading>Upload BCP/DRP & Audit Documents</SectionHeading>
      <p className="text-xs text-muted-foreground">
        BCP/DRP documents, audit reports, incident response plans.
      </p>
      <OnboardingUploadZone
        stepKey="step5"
        docTypes={STEP_DOC_TYPES[5]}
        uploadedDocs={uploadedDocs}
        onDocUploaded={onDocUploaded}
        onDocRemoved={onDocRemoved}
      />
    </div>
  )
}

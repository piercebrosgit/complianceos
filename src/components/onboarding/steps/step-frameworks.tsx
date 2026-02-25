'use client'

import { Label } from '@/components/ui/label'
import type { OnboardingProfile } from '../types'
import { FRAMEWORKS } from '../constants'
import { CheckboxGroup } from '../helpers'

interface StepFrameworksProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
}

export function StepFrameworks({ profile, update }: StepFrameworksProps) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        Compliance Frameworks
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Select the frameworks your organization needs to comply with. This drives the control
        assessment questions in Step 7 and the gap analysis after onboarding.
      </p>

      <div className="space-y-1.5">
        <Label>Required Compliance Frameworks</Label>
        <p className="text-xs text-muted-foreground">Frameworks you must comply with.</p>
        <CheckboxGroup
          options={FRAMEWORKS}
          selected={profile.frameworks}
          onChange={v => update('frameworks', v)}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Current Certifications</Label>
        <p className="text-xs text-muted-foreground">Frameworks you are already certified or compliant with.</p>
        <CheckboxGroup
          options={FRAMEWORKS}
          selected={profile.currentCertifications}
          onChange={v => update('currentCertifications', v)}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Target Certifications</Label>
        <p className="text-xs text-muted-foreground">Frameworks you are working towards achieving.</p>
        <CheckboxGroup
          options={FRAMEWORKS}
          selected={profile.targetCertifications}
          onChange={v => update('targetCertifications', v)}
        />
      </div>
    </div>
  )
}

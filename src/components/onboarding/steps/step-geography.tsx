'use client'

import type { OnboardingProfile } from '../types'
import { LabelledInput, LabelledTextarea, SwitchField } from '../helpers'

interface StepGeographyProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
}

export function StepGeography({ profile, update }: StepGeographyProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        Geography & Operations
      </h2>
      <LabelledInput
        label="Headquarters Country"
        value={profile.headquartersCountry}
        onChange={e => update('headquartersCountry', e.target.value)}
        placeholder="United States"
      />
      <LabelledTextarea
        label="Operating Countries"
        value={profile.operatingCountries}
        onChange={e => update('operatingCountries', e.target.value)}
        rows={2}
        placeholder="List all countries where you operate..."
      />
      <LabelledTextarea
        label="Data Storage Countries"
        value={profile.dataStorageLocations}
        onChange={e => update('dataStorageLocations', e.target.value)}
        rows={2}
        placeholder="Countries where your data is stored (e.g., United States, Germany, Singapore)"
      />
      <SwitchField
        label="Remote Workforce?"
        value={profile.remoteWorkforce}
        onChange={v => update('remoteWorkforce', v)}
      />
      {profile.remoteWorkforce && (
        <LabelledInput
          label="Remote Percentage"
          value={profile.remotePercentage}
          onChange={e => update('remotePercentage', e.target.value)}
          placeholder="e.g., 60%"
        />
      )}
    </div>
  )
}

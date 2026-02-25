'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import type { OnboardingProfile } from '../types'
import { INDUSTRIES, EMPLOYEE_COUNTS, INDUSTRY_LABEL_MAP } from '../constants'
import { LabelledInput, LabelledTextarea, LabelledSelect } from '../helpers'

interface StepOrganizationProps {
  profile: OnboardingProfile
  update: <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => void
}

export function StepOrganization({ profile, update }: StepOrganizationProps) {
  const [scanning, setScanning] = useState(false)
  const [scanningUrl, setScanningUrl] = useState<string | null>(null)

  const scanWebsite = async (url: string) => {
    if (!url) return
    setScanningUrl(url)
    setScanning(true)
    try {
      const res = await fetch('/api/v1/ai/scan-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Scan failed')
      }
      const data = await res.json()
      const ext = data.extracted
      update('companyName', ext.company_name || profile.companyName)
      update('industry', INDUSTRY_LABEL_MAP[ext.industry] || profile.industry)
      update('description',
        ext.company_description
          ? profile.description
            ? `${profile.description}\n${ext.company_description}`
            : ext.company_description
          : profile.description
      )
      update('productsServices',
        ext.products_services
          ? profile.productsServices
            ? `${profile.productsServices}\n${ext.products_services}`
            : ext.products_services
          : profile.productsServices
      )
      update('headquartersCountry', ext.headquarters_country || profile.headquartersCountry)
      update('operatingCountries', ext.operating_countries || profile.operatingCountries)
      update('employeeCount', ext.employee_count || profile.employeeCount)
      update('infrastructureType', ext.infrastructure_type || profile.infrastructureType)
      if (ext.cloud_providers?.length > 0) {
        const merged = [...new Set([...profile.cloudProviders, ...ext.cloud_providers])]
        update('cloudProviders', merged)
      }
      toast.success(`Scanned ${url}`)
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Scan failed'
      toast.error(message)
    } finally {
      setScanning(false)
      setScanningUrl(null)
    }
  }

  const addWebsite = () => {
    update('additionalWebsites', [...profile.additionalWebsites, ''])
  }

  const updateWebsite = (index: number, value: string) => {
    const updated = [...profile.additionalWebsites]
    updated[index] = value
    update('additionalWebsites', updated)
  }

  const removeWebsite = (index: number) => {
    update('additionalWebsites', profile.additionalWebsites.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">
        Organization Details
      </h2>
      <LabelledInput
        label="Company Name"
        value={profile.companyName}
        onChange={e => update('companyName', e.target.value)}
        placeholder="Acme Corp"
      />

      {/* Primary website */}
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <LabelledInput
            label="Website"
            value={profile.website}
            onChange={e => update('website', e.target.value)}
            placeholder="https://acme.com"
          />
        </div>
        <Button
          variant="secondary"
          onClick={() => scanWebsite(profile.website)}
          disabled={!profile.website || scanning}
        >
          {scanning && scanningUrl === profile.website && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Scan
        </Button>
      </div>

      {/* Additional websites */}
      {profile.additionalWebsites.map((url, index) => (
        <div key={index} className="flex gap-2 items-end">
          <div className="flex-1">
            <Label className={index === 0 ? '' : 'sr-only'}>Additional URL</Label>
            <Input
              value={url}
              onChange={e => updateWebsite(index, e.target.value)}
              placeholder="https://..."
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => scanWebsite(url)}
            disabled={!url || scanning}
          >
            {scanning && scanningUrl === url && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Scan
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => removeWebsite(index)}
            className="text-muted-foreground hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}

      <Button variant="outline" size="sm" onClick={addWebsite} className="gap-1.5">
        <Plus className="h-3.5 w-3.5" />
        Add another URL
      </Button>

      <LabelledSelect
        label="Industry"
        options={INDUSTRIES}
        value={profile.industry}
        onValueChange={v => update('industry', v)}
        placeholder="Select industry..."
      />
      <LabelledSelect
        label="Employee Count"
        options={EMPLOYEE_COUNTS}
        value={profile.employeeCount}
        onValueChange={v => update('employeeCount', v)}
      />
      <LabelledTextarea
        label="Company Description"
        value={profile.description}
        onChange={e => update('description', e.target.value)}
        rows={3}
        placeholder="Brief description of your organization..."
      />
      <LabelledTextarea
        label="Products & Services"
        value={profile.productsServices}
        onChange={e => update('productsServices', e.target.value)}
        rows={3}
        placeholder="What products or services do you offer?"
      />
    </div>
  )
}

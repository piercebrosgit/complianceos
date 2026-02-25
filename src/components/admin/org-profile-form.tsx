'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/utils/api-client';
import type { OnboardingProfile } from '@/components/onboarding/types';
import { initialProfile } from '@/components/onboarding/types';
import {
  FRAMEWORKS,
  INDUSTRIES,
  DATA_TYPES,
  CLOUD_PROVIDERS,
  INFRASTRUCTURE_TYPES,
  EMPLOYEE_COUNTS,
  SENSITIVE_DATA_VOLUMES,
} from '@/components/onboarding/constants';

export function OrgProfileForm() {
  const [profile, setProfile] = useState<OnboardingProfile>(initialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<{ onboarding_profile: OnboardingProfile | null }>('/onboarding/profile').then(({ data }) => {
      if (data?.onboarding_profile) {
        setProfile((prev) => ({ ...prev, ...data.onboarding_profile }));
      }
      setLoading(false);
    });
  }, []);

  function update<K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) {
    setProfile((prev) => ({ ...prev, [key]: value }));
  }

  function toggleArrayItem(key: keyof OnboardingProfile, item: string) {
    setProfile((prev) => {
      const arr = prev[key] as string[];
      const next = arr.includes(item) ? arr.filter((v) => v !== item) : [...arr, item];
      return { ...prev, [key]: next };
    });
  }

  async function handleSave() {
    setSaving(true);
    const { error } = await api.post('/onboarding/profile', {
      partial: true,
      currentStep: 0,
      ...profile,
    });
    setSaving(false);
    if (error) {
      toast.error('Failed to save profile: ' + error);
    } else {
      toast.success('Org profile saved');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Company Info */}
      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>Basic details about your organization used for AI-generated content.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input id="companyName" value={profile.companyName} onChange={(e) => update('companyName', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input id="website" value={profile.website} onChange={(e) => update('website', e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={3} value={profile.description} onChange={(e) => update('description', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="productsServices">Products &amp; Services</Label>
            <Textarea id="productsServices" rows={2} value={profile.productsServices} onChange={(e) => update('productsServices', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Industry</Label>
              <Select value={profile.industry} onValueChange={(v) => update('industry', v)}>
                <SelectTrigger><SelectValue placeholder="Select industry" /></SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map((i) => (
                    <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Employee Count</Label>
              <Select value={profile.employeeCount} onValueChange={(v) => update('employeeCount', v)}>
                <SelectTrigger><SelectValue placeholder="Select range" /></SelectTrigger>
                <SelectContent>
                  {EMPLOYEE_COUNTS.map((e) => (
                    <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Compliance Frameworks */}
      <Card>
        <CardHeader>
          <CardTitle>Compliance Frameworks</CardTitle>
          <CardDescription>Select the frameworks your organization follows or targets.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {FRAMEWORKS.map((fw) => (
              <label key={fw.key} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={profile.frameworks.includes(fw.key)}
                  onCheckedChange={() => toggleArrayItem('frameworks', fw.key)}
                />
                <span className="text-sm">{fw.label}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Geography */}
      <Card>
        <CardHeader>
          <CardTitle>Geography</CardTitle>
          <CardDescription>Where your organization operates and stores data.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="headquartersCountry">Headquarters Country</Label>
              <Input id="headquartersCountry" value={profile.headquartersCountry} onChange={(e) => update('headquartersCountry', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="operatingCountries">Operating Countries</Label>
              <Input id="operatingCountries" value={profile.operatingCountries} onChange={(e) => update('operatingCountries', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dataStorageLocations">Data Storage Locations</Label>
              <Input id="dataStorageLocations" value={profile.dataStorageLocations} onChange={(e) => update('dataStorageLocations', e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data & Infrastructure */}
      <Card>
        <CardHeader>
          <CardTitle>Data &amp; Infrastructure</CardTitle>
          <CardDescription>Types of data handled and infrastructure setup.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Data Types</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {DATA_TYPES.map((dt) => (
                <label key={dt.key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={profile.dataTypes.includes(dt.key)}
                    onCheckedChange={() => toggleArrayItem('dataTypes', dt.key)}
                  />
                  <span className="text-sm">{dt.label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Infrastructure Type</Label>
              <Select value={profile.infrastructureType} onValueChange={(v) => update('infrastructureType', v)}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {INFRASTRUCTURE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Sensitive Data Volume</Label>
              <Select value={profile.sensitiveDataVolume} onValueChange={(v) => update('sensitiveDataVolume', v)}>
                <SelectTrigger><SelectValue placeholder="Select volume" /></SelectTrigger>
                <SelectContent>
                  {SENSITIVE_DATA_VOLUMES.map((v) => (
                    <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Cloud Providers</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {CLOUD_PROVIDERS.map((cp) => (
                <label key={cp.key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={profile.cloudProviders.includes(cp.key)}
                    onCheckedChange={() => toggleArrayItem('cloudProviders', cp.key)}
                  />
                  <span className="text-sm">{cp.label}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Posture */}
      <Card>
        <CardHeader>
          <CardTitle>Security Posture</CardTitle>
          <CardDescription>Key security roles and capabilities.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              ['hasCISO', 'Has CISO'],
              ['hasDPO', 'Has DPO'],
              ['hasIncidentResponse', 'Has Incident Response Plan'],
              ['hasSecurityTraining', 'Has Security Training Program'],
              ['hasBCP', 'Has Business Continuity Plan'],
              ['hasDRP', 'Has Disaster Recovery Plan'],
              ['hasRiskRegister', 'Has Risk Register'],
            ] as const).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-md border p-3">
                <Label htmlFor={key} className="cursor-pointer">{label}</Label>
                <Switch
                  id={key}
                  checked={profile[key] as boolean}
                  onCheckedChange={(v) => update(key, v)}
                />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="securityTeamSize">Security Team Size</Label>
            <Input id="securityTeamSize" value={profile.securityTeamSize} onChange={(e) => update('securityTeamSize', e.target.value)} placeholder="e.g. 3" />
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Profile
        </Button>
      </div>
    </div>
  );
}

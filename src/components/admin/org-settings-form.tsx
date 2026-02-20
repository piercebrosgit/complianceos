'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import type { OrgSettings } from '@/types/user';

export function OrgSettingsForm() {
  const [org, setOrg] = useState<OrgSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [country, setCountry] = useState('');
  const [employeeCount, setEmployeeCount] = useState('');

  useEffect(() => {
    api.get<OrgSettings>('/organizations').then(({ data }) => {
      if (data) {
        setOrg(data);
        setName(data.name);
        setIndustry(data.industry ?? '');
        setCountry(data.country ?? '');
        setEmployeeCount(data.employee_count ?? '');
      }
      setLoading(false);
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    const { data, error } = await api.patch<OrgSettings>('/organizations', {
      name: name.trim(),
      industry: industry.trim() || null,
      country: country.trim() || null,
      employee_count: employeeCount.trim() || null,
    });

    setSaving(false);
    if (error) {
      toast.error(error);
    } else {
      if (data) setOrg(data);
      toast.success('Organization settings saved');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization Settings</CardTitle>
        <CardDescription>Manage your organization details</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Tier badge */}
        <div className="space-y-2">
          <Label>Plan</Label>
          <div>
            <Badge variant="secondary" className="capitalize">
              {org?.tier ?? 'free'}
            </Badge>
            <p className="text-xs text-muted-foreground mt-1">
              Contact support to change your plan
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="org_name">Organization Name</Label>
          <Input
            id="org_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Organization"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="industry">Industry</Label>
          <Input
            id="industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g. Financial Services"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="country">Country</Label>
          <Input
            id="country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g. United States"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="employee_count">Employee Count</Label>
          <Input
            id="employee_count"
            value={employeeCount}
            onChange={(e) => setEmployeeCount(e.target.value)}
            placeholder="e.g. 50-100"
          />
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving || !name.trim()}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

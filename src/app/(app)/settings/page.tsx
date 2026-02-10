'use client';

import { Key, Palette, Users, Globe } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ApiKeysForm } from '@/components/settings/api-keys-form';
import { TrustedSourcesConfig } from '@/components/research/trusted-sources-config';
import { OrgMembers } from '@/components/settings/org-members';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and application preferences.
        </p>
      </div>

      <Tabs defaultValue="api-keys">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="api-keys" className="min-h-[48px]">
            <Key className="mr-2 h-4 w-4" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="appearance" className="min-h-[48px]">
            <Palette className="mr-2 h-4 w-4" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="trusted-sources" className="min-h-[48px]">
            <Globe className="mr-2 h-4 w-4" />
            Trusted Sources
          </TabsTrigger>
          <TabsTrigger value="organization" className="min-h-[48px]">
            <Users className="mr-2 h-4 w-4" />
            Organization
          </TabsTrigger>
        </TabsList>

        <TabsContent value="api-keys" className="space-y-4">
          <ApiKeysForm />
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize how Documentor looks and feels.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger className="min-h-[48px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trusted-sources">
          <Card>
            <CardHeader>
              <CardTitle>Trusted Sources</CardTitle>
              <CardDescription>
                Manage domains that are considered reliable for web research citations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TrustedSourcesConfig />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="organization">
          <OrgMembers />
        </TabsContent>
      </Tabs>
    </div>
  );
}

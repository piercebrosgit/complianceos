'use client';

import Link from 'next/link';
import { Key, Palette, Users, Bug, ScrollText } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ApiKeysForm } from '@/components/settings/api-keys-form';
import { OrgMembers } from '@/components/settings/org-members';
import { AppearanceSettings } from '@/components/settings/appearance-settings';

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and application preferences.
        </p>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href="/settings/audit">
            <ScrollText className="h-4 w-4 mr-2" />
            Audit Trail
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/settings/logs">
            <Bug className="h-4 w-4 mr-2" />
            Debug Logs
          </Link>
        </Button>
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
          <TabsTrigger value="organization" className="min-h-[48px]">
            <Users className="mr-2 h-4 w-4" />
            Organization
          </TabsTrigger>
        </TabsList>

        <TabsContent value="api-keys" className="space-y-4">
          <ApiKeysForm />
        </TabsContent>

        <TabsContent value="appearance">
          <AppearanceSettings />
        </TabsContent>

        <TabsContent value="organization">
          <OrgMembers />
        </TabsContent>
      </Tabs>
    </div>
  );
}

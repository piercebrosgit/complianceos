'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OrgSettingsForm } from '@/components/admin/org-settings-form';
import { MembersPanel } from '@/components/admin/members-panel';
import { DepartmentsPanel } from '@/components/admin/departments-panel';
import { OrgProfileForm } from '@/components/admin/org-profile-form';

export default function AdminPage() {
  return (
    <div className="container mx-auto max-w-5xl py-8 px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Organization Admin</h1>
        <p className="text-muted-foreground mt-1">
          Manage your organization settings, members, and departments.
        </p>
      </div>

      <Tabs defaultValue="organization" className="space-y-6">
        <TabsList>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="profile">Org Profile</TabsTrigger>
        </TabsList>

        <TabsContent value="organization">
          <OrgSettingsForm />
        </TabsContent>

        <TabsContent value="members">
          <MembersPanel />
        </TabsContent>

        <TabsContent value="departments">
          <DepartmentsPanel />
        </TabsContent>

        <TabsContent value="profile">
          <OrgProfileForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}

'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ModelConfigPanel } from '@/components/admin/model-config-panel';
import { RegulationLibraryPanel } from '@/components/admin/regulation-library-panel';

export default function SystemAdminPage() {
  return (
    <div className="container mx-auto max-w-5xl py-8 px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">System Administration</h1>
        <p className="text-muted-foreground mt-1">
          Platform-level configuration for AI models, regulations, and system settings.
        </p>
      </div>

      <Tabs defaultValue="models" className="space-y-6">
        <TabsList>
          <TabsTrigger value="models">AI Models</TabsTrigger>
          <TabsTrigger value="regulations">Regulations</TabsTrigger>
        </TabsList>

        <TabsContent value="models">
          <ModelConfigPanel />
        </TabsContent>

        <TabsContent value="regulations">
          <RegulationLibraryPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

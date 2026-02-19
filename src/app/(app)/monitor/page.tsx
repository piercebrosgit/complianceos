"use client";

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChangeFeed } from '@/components/monitor/change-feed';
import { ManualChangeForm } from '@/components/monitor/manual-change-form';

export default function ChangeMonitorPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Change Monitor</h1>
        <p className="text-muted-foreground">Track regulatory and organizational changes.</p>
      </div>
      <Tabs defaultValue="feed">
        <TabsList>
          <TabsTrigger value="feed">Change Feed</TabsTrigger>
          <TabsTrigger value="log">Log Change</TabsTrigger>
        </TabsList>
        <TabsContent value="feed" className="mt-4">
          <ChangeFeed key={refreshKey} />
        </TabsContent>
        <TabsContent value="log" className="mt-4">
          <ManualChangeForm onCreated={() => setRefreshKey((k) => k + 1)} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

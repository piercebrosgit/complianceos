"use client";

import { RecentDocs } from "@/components/dashboard/recent-docs";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { QuickCreate } from "@/components/dashboard/quick-create";
import { UsageStats } from "@/components/dashboard/usage-stats";
import { EditorShortcut } from "@/components/dashboard/editor-shortcut";
import { ValidatorShortcut } from "@/components/dashboard/validator-shortcut";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to Documentor. Create and manage your documents.
        </p>
      </div>

      {/* Widget grid */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-4">
          <QuickCreate />
          <EditorShortcut />
          <ValidatorShortcut />
        </div>
        <UsageStats />
        <RecentDocs />
        <ActivityFeed className="md:col-span-2 lg:col-span-3" />
      </div>
    </div>
  );
}

"use client";

import { RecentDocs } from "@/components/dashboard/recent-docs";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { QuickCreate } from "@/components/dashboard/quick-create";
import { UsageStats } from "@/components/dashboard/usage-stats";
import { EditorShortcut } from "@/components/dashboard/editor-shortcut";
import { ReportsWidget } from "@/components/dashboard/validator-shortcut";
import { PolicyHealthWidget } from "@/components/dashboard/policy-health-widget";
import { UpcomingReviewsWidget } from "@/components/dashboard/upcoming-reviews-widget";
import { RecentChangesWidget } from "@/components/dashboard/recent-changes-widget";
import { DepartmentOverviewWidget } from "@/components/dashboard/department-overview-widget";
import { ExpiringContractsWidget } from "@/components/dashboard/expiring-contracts-widget";
import { VendorRiskWidget } from "@/components/dashboard/vendor-risk-widget";
import { RiskSummaryWidget } from "@/components/dashboard/risk-summary-widget";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-xl border p-6">
        <div className="absolute inset-0 bg-gradient-vibrant opacity-[0.07]" />
        <div className="relative">
          <h1 className="text-3xl font-bold tracking-tight text-gradient-brand">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome to ComplianceOS. Manage your policies, compliance, and risk.
          </p>
        </div>
      </div>

      {/* Widget grid */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-4">
          <QuickCreate />
          <EditorShortcut />
          <ReportsWidget />
        </div>
        <UsageStats />
        <RecentDocs />
        <ActivityFeed className="md:col-span-2 lg:col-span-3" />

        {/* Policy Management */}
        <PolicyHealthWidget className="border-l-4 border-l-brand" />
        <UpcomingReviewsWidget className="border-l-4 border-l-accent-red" />
        <RecentChangesWidget className="border-l-4 border-l-brand" />
        <DepartmentOverviewWidget className="md:col-span-2 lg:col-span-3 border-l-4 border-l-brand" />

        {/* Contract Management */}
        <ExpiringContractsWidget className="border-l-4 border-l-accent-yellow" />

        {/* Vendor & Risk Management */}
        <VendorRiskWidget className="border-l-4 border-l-accent-yellow" />
        <RiskSummaryWidget className="border-l-4 border-l-accent-red" />
      </div>
    </div>
  );
}

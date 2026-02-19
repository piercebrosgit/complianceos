import { ChangeFeed } from '@/components/monitor/change-feed';

export default function ActiveAlertsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Active Alerts</h1>
        <p className="text-muted-foreground">Changes requiring action.</p>
      </div>
      <ChangeFeed />
    </div>
  );
}

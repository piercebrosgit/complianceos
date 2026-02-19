import { VendorDashboard } from '@/components/vendors/vendor-dashboard';

export default function VendorsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Vendors</h1>
        <p className="text-muted-foreground">Manage vendors, run security assessments, and track risk.</p>
      </div>
      <VendorDashboard />
    </div>
  );
}

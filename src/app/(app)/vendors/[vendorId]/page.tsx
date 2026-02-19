import { VendorDetail } from '@/components/vendors/vendor-detail';

export default async function VendorDetailPage({ params }: { params: Promise<{ vendorId: string }> }) {
  const { vendorId } = await params;
  return (
    <div className="space-y-6">
      <VendorDetail vendorId={vendorId} />
    </div>
  );
}

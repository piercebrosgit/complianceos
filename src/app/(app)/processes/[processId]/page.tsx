import { ProcessDetail } from "@/components/processes/process-detail";

export default async function ProcessDetailPage({
  params,
}: {
  params: Promise<{ processId: string }>;
}) {
  const { processId } = await params;
  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      <ProcessDetail processId={processId} />
    </div>
  );
}

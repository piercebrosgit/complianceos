import { QuestionnaireDetail } from "@/components/questionnaires/questionnaire-detail";

export default async function QuestionnaireDetailPage({
  params,
}: {
  params: Promise<{ questionnaireId: string }>;
}) {
  const { questionnaireId } = await params;
  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      <QuestionnaireDetail questionnaireId={questionnaireId} />
    </div>
  );
}

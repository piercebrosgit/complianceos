import { ImportWizard } from "@/components/questionnaires/import-wizard";

export default function ImportQuestionnairePage() {
  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">Import Questionnaire</h1>
      <ImportWizard />
    </div>
  );
}

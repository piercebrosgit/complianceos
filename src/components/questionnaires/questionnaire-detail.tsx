"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/utils/api-client";
import type { QuestionnaireWithItems, QuestionnaireItem } from "@/types/questionnaire";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuestionnaireProgress } from "./questionnaire-progress";
import { QuestionReview } from "./question-review";
import { Sparkles, Download, Send } from "lucide-react";

const statusColors: Record<string, string> = {
  imported: "bg-muted text-muted-foreground",
  in_progress: "bg-brand/10 text-brand",
  ai_review: "bg-warning-subtle-bg text-warning-subtle-text",
  human_review: "bg-warning-subtle-bg text-warning-subtle-text",
  submitted: "bg-success-subtle-bg text-success-subtle-text",
};

export function QuestionnaireDetail({ questionnaireId }: { questionnaireId: string }) {
  const router = useRouter();
  const [data, setData] = useState<QuestionnaireWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiRunning, setAiRunning] = useState(false);

  const load = () => {
    api.get<QuestionnaireWithItems>(`/questionnaires/${questionnaireId}`).then(({ data: d }) => {
      setData(d ?? null);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, [questionnaireId]);

  const startAiAnswer = async () => {
    setAiRunning(true);
    await api.post(`/questionnaires/${questionnaireId}/ai-answer`, {});
    // Refresh after a short delay
    setTimeout(load, 2000);
  };

  const submitQuestionnaire = async () => {
    await api.patch(`/questionnaires/${questionnaireId}`, { status: "submitted" });
    load();
  };

  const handleItemUpdate = (updated: QuestionnaireItem) => {
    if (!data) return;
    setData({
      ...data,
      items: data.items.map((i) => (i.id === updated.id ? updated : i)),
    });
  };

  if (loading) return <p className="text-muted-foreground text-center py-8">Loading...</p>;
  if (!data) return <p className="text-muted-foreground text-center py-8">Questionnaire not found</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{data.title}</h1>
          <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
            <Badge className={statusColors[data.status]}>{data.status.replace("_", " ")}</Badge>
            {data.sender_name && <span>From: {data.sender_name}</span>}
            {data.due_date && <span>Due: {new Date(data.due_date).toLocaleDateString()}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={startAiAnswer}
            disabled={aiRunning || data.status === "ai_review" || data.status === "submitted"}
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {aiRunning || data.status === "ai_review" ? "AI Running..." : "AI Auto-Answer"}
          </Button>
          <a href={`/api/v1/questionnaires/${questionnaireId}/export?format=csv`}>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" /> Export
            </Button>
          </a>
          {data.status !== "submitted" && (
            <Button onClick={submitQuestionnaire}>
              <Send className="h-4 w-4 mr-2" /> Submit
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <QuestionnaireProgress items={data.items} totalItems={data.total_items} />
        </CardContent>
      </Card>

      <div className="space-y-4">
        {data.items.map((item) => (
          <QuestionReview
            key={item.id}
            item={item}
            questionnaireId={questionnaireId}
            onUpdate={handleItemUpdate}
          />
        ))}
      </div>
    </div>
  );
}

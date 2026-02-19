"use client";

import { useState } from "react";
import { api } from "@/lib/utils/api-client";
import type { QuestionnaireItem } from "@/types/questionnaire";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Check, Flag, Sparkles } from "lucide-react";

interface QuestionReviewProps {
  item: QuestionnaireItem;
  questionnaireId: string;
  onUpdate: (updated: QuestionnaireItem) => void;
}

const confidenceColor = (c: number) => {
  if (c >= 0.8) return "bg-success-subtle-bg text-success-subtle-text";
  if (c >= 0.5) return "bg-warning-subtle-bg text-warning-subtle-text";
  return "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400";
};

const statusBadge: Record<string, string> = {
  unanswered: "bg-muted text-muted-foreground",
  ai_draft: "bg-brand/10 text-brand",
  human_edited: "bg-warning-subtle-bg text-warning-subtle-text",
  approved: "bg-success-subtle-bg text-success-subtle-text",
  flagged: "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400",
};

export function QuestionReview({ item, questionnaireId, onUpdate }: QuestionReviewProps) {
  const [answer, setAnswer] = useState(item.answer ?? item.ai_suggested_answer ?? "");
  const [saving, setSaving] = useState(false);

  const save = async (status?: string) => {
    setSaving(true);
    const body: Record<string, unknown> = { answer };
    if (status) body.status = status;
    const { data } = await api.patch<QuestionnaireItem>(
      `/questionnaires/${questionnaireId}/items/${item.id}`,
      body
    );
    if (data) onUpdate(data);
    setSaving(false);
  };

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-muted-foreground">#{item.order_index + 1}</span>
            {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
            <Badge className={statusBadge[item.status] ?? "bg-muted"}>{item.status.replace("_", " ")}</Badge>
          </div>
          <p className="font-medium">{item.question}</p>
        </div>
        {item.confidence != null && (
          <Badge className={confidenceColor(item.confidence)}>
            {Math.round(item.confidence * 100)}%
          </Badge>
        )}
      </div>

      {item.ai_suggested_answer && item.status === "ai_draft" && (
        <div className="bg-brand/5 border border-brand/20 rounded-md p-3">
          <div className="flex items-center gap-1 text-xs text-brand mb-1">
            <Sparkles className="h-3 w-3" /> AI Suggestion
          </div>
          <p className="text-sm">{item.ai_suggested_answer}</p>
        </div>
      )}

      {item.source_references && item.source_references.length > 0 && (
        <div className="text-xs text-muted-foreground space-y-1">
          <span className="font-medium">Sources:</span>
          {item.source_references.map((ref, i) => (
            <div key={i} className="ml-2">
              <span className="font-medium">{ref.title}</span>
              {ref.excerpt && <span className="italic"> &mdash; &ldquo;{ref.excerpt.slice(0, 100)}...&rdquo;</span>}
            </div>
          ))}
        </div>
      )}

      <Textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder="Type your answer..."
        rows={3}
      />

      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => save("approved")} disabled={saving || !answer}>
          <Check className="h-4 w-4 mr-1" /> Approve
        </Button>
        <Button size="sm" variant="outline" onClick={() => save()} disabled={saving}>
          Save Draft
        </Button>
        <Button size="sm" variant="outline" onClick={() => save("flagged")} disabled={saving} className="text-red-500">
          <Flag className="h-4 w-4 mr-1" /> Flag
        </Button>
      </div>
    </div>
  );
}

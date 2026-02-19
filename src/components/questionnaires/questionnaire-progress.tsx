"use client";

import type { QuestionnaireItem } from "@/types/questionnaire";

interface QuestionnaireProgressProps {
  items: QuestionnaireItem[];
  totalItems: number;
}

export function QuestionnaireProgress({ items, totalItems }: QuestionnaireProgressProps) {
  const answered = items.filter((i) => i.status !== "unanswered").length;
  const approved = items.filter((i) => i.status === "approved").length;
  const flagged = items.filter((i) => i.status === "flagged").length;
  const aiDraft = items.filter((i) => i.status === "ai_draft").length;

  const pct = (n: number) => totalItems > 0 ? Math.round((n / totalItems) * 100) : 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-4 text-center text-sm">
        <div>
          <div className="text-2xl font-bold">{answered}</div>
          <div className="text-muted-foreground">Answered</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-brand">{aiDraft}</div>
          <div className="text-muted-foreground">AI Draft</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-success-subtle-text">{approved}</div>
          <div className="text-muted-foreground">Approved</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-red-500">{flagged}</div>
          <div className="text-muted-foreground">Flagged</div>
        </div>
      </div>
      <div className="h-3 rounded-full bg-muted overflow-hidden flex">
        {approved > 0 && (
          <div className="bg-success-subtle-text h-full" style={{ width: `${pct(approved)}%` }} />
        )}
        {aiDraft > 0 && (
          <div className="bg-brand h-full" style={{ width: `${pct(aiDraft)}%` }} />
        )}
        {flagged > 0 && (
          <div className="bg-red-500 h-full" style={{ width: `${pct(flagged)}%` }} />
        )}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        {pct(answered)}% complete ({answered}/{totalItems})
      </p>
    </div>
  );
}

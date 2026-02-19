"use client";

import { useState } from "react";
import { api } from "@/lib/utils/api-client";
import type { GrcProcessRun } from "@/types/grc-process";
import type { ChecklistStateItem } from "@/types/grc-process";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Check, Play } from "lucide-react";

interface ChecklistRunnerProps {
  run: GrcProcessRun;
  processId: string;
  onUpdate: (updated: GrcProcessRun) => void;
}

const statusColors: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  in_progress: "bg-brand/10 text-brand",
  completed: "bg-success-subtle-bg text-success-subtle-text",
  overdue: "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400",
  skipped: "bg-muted text-muted-foreground",
};

export function ChecklistRunner({ run, processId, onUpdate }: ChecklistRunnerProps) {
  const [items, setItems] = useState<ChecklistStateItem[]>(
    (run.checklist_state as ChecklistStateItem[]) ?? []
  );
  const [notes, setNotes] = useState(run.notes ?? "");
  const [saving, setSaving] = useState(false);

  const toggleItem = (index: number) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      checked: !updated[index].checked,
      checked_at: !updated[index].checked ? new Date().toISOString() : undefined,
    };
    setItems(updated);
  };

  const save = async (newStatus?: string) => {
    setSaving(true);
    const body: Record<string, unknown> = { checklist_state: items, notes };
    if (newStatus) body.status = newStatus;

    const { data } = await api.patch<GrcProcessRun>(
      `/processes/${processId}/runs/${run.id}`,
      body
    );
    if (data) onUpdate(data);
    setSaving(false);
  };

  const allChecked = items.every((i) => i.checked);
  const isEditable = run.status !== "completed" && run.status !== "skipped";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-medium">{run.period_label}</span>
          <Badge className={statusColors[run.status]}>{run.status.replace("_", " ")}</Badge>
        </div>
        <span className="text-sm text-muted-foreground">
          Due: {new Date(run.due_at).toLocaleDateString()}
        </span>
      </div>

      <div className="space-y-2">
        {items.map((item, i) => (
          <label
            key={i}
            className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
              item.checked ? "bg-success-subtle-bg/50 border-success-subtle-text/20" : ""
            } ${isEditable ? "cursor-pointer hover:bg-muted/50" : ""}`}
          >
            <input
              type="checkbox"
              checked={item.checked}
              onChange={() => isEditable && toggleItem(i)}
              disabled={!isEditable}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span className={item.checked ? "line-through text-muted-foreground" : ""}>
              {item.label}
            </span>
          </label>
        ))}
      </div>

      {isEditable && (
        <>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Run notes (optional)..."
            rows={2}
          />
          <div className="flex items-center gap-2">
            {run.status === "pending" && (
              <Button size="sm" variant="outline" onClick={() => save("in_progress")} disabled={saving}>
                <Play className="h-4 w-4 mr-1" /> Start
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => save()} disabled={saving}>
              Save Progress
            </Button>
            <Button size="sm" onClick={() => save("completed")} disabled={saving || !allChecked}>
              <Check className="h-4 w-4 mr-1" /> Complete
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

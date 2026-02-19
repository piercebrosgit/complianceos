"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Loader2,
  XCircle,
  ChevronRight,
  Pause,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useGenerationStore } from "@/lib/stores/generation-store";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";

interface JobStatusPanelProps {
  documentId: string;
}

const statusIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  planned: Circle,
  queued: Circle,
  running: Loader2,
  drafted: CheckCircle2,
  validated: CheckCircle2,
  failed: XCircle,
};

const statusColors: Record<string, string> = {
  planned: "text-muted-foreground",
  queued: "text-muted-foreground",
  running: "text-brand animate-spin",
  drafted: "text-warning",
  validated: "text-success",
  failed: "text-destructive",
};

export function JobStatusPanel({ documentId }: JobStatusPanelProps) {
  const {
    activeJob,
    jobProgress,
    sectionStatuses,
    isGenerating,
    setGenerating,
    setActiveJob,
  } = useGenerationStore();
  const [cancelling, setCancelling] = useState(false);

  if (!isGenerating && !activeJob) return null;

  async function handleCancel() {
    if (!activeJob) return;
    setCancelling(true);
    try {
      const { error } = await api.post(`/jobs/${activeJob.id}`, {
        action: "cancel",
      });
      if (error) {
        toast.error("Failed to cancel generation", { description: error });
      } else {
        setGenerating(false);
        setActiveJob(null);
      }
    } catch (err) {
      toast.error("Failed to cancel generation", { description: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      setCancelling(false);
    }
  }

  const progress = jobProgress
    ? Math.round(
        (jobProgress.completedSections /
          Math.max(jobProgress.totalSections, 1)) *
          100
      )
    : 0;

  return (
    <aside className="hidden lg:flex w-72 flex-col border-l bg-background">
      <div className="border-b p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold">Generation Progress</h3>
          {isGenerating && (
            <Button
              variant="outline"
              size="sm"
              className="h-7"
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <Pause className="h-3 w-3 mr-1" />
              )}
              {cancelling ? "Cancelling..." : "Cancel"}
            </Button>
          )}
        </div>
        {jobProgress && (
          <>
            <Progress value={progress} className="h-2 mb-1" />
            <p className="text-xs text-muted-foreground">
              {jobProgress.completedSections} / {jobProgress.totalSections}{" "}
              sections
            </p>
          </>
        )}
        {activeJob && (
          <Badge variant="secondary" className="mt-2">
            {activeJob.status}
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-1">
          {Object.entries(sectionStatuses).map(([sectionId, status]) => {
            const Icon = statusIcons[status] || Circle;
            const colorClass = statusColors[status] || "";

            return (
              <div
                key={sectionId}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-sm"
              >
                <Icon className={`h-4 w-4 shrink-0 ${colorClass}`} />
                <span className="truncate text-xs">
                  {sectionId.substring(0, 8)}...
                </span>
                <span className="ml-auto text-xs text-muted-foreground capitalize">
                  {status}
                </span>
              </div>
            );
          })}
          {Object.keys(sectionStatuses).length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">
              Section statuses will appear here during generation.
            </p>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}

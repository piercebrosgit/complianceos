"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  Sparkles,
  Search,
  Zap,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { api } from "@/lib/utils/api-client";

interface OperationBreakdown {
  operation: string;
  model_id: string;
  calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

interface ServiceUsage {
  service: string;
  display_name: string;
  total_calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  last_used: string | null;
  operations: OperationBreakdown[];
}

interface UsageData {
  services: ServiceUsage[];
  totals: {
    total_calls: number;
    total_tokens: number;
    doc_count: number;
    section_count: number;
  };
  period: {
    start: string;
    end: string;
    label: string;
  };
}

const SERVICE_CONFIG: Record<
  string,
  { icon: React.ElementType; color: string; bgColor: string }
> = {
  gemini: {
    icon: Sparkles,
    color: "text-violet-600 dark:text-violet-400",
    bgColor: "bg-violet-100 dark:bg-violet-900/40",
  },
  tavily: {
    icon: Search,
    color: "text-emerald-600 dark:text-emerald-400",
    bgColor: "bg-emerald-100 dark:bg-emerald-900/40",
  },
  inngest: {
    icon: Zap,
    color: "text-amber-600 dark:text-amber-400",
    bgColor: "bg-amber-100 dark:bg-amber-900/40",
  },
};

const OPERATION_LABELS: Record<string, string> = {
  // Gemini operations
  plan_document: "Plan document",
  draft_section: "Draft section",
  continuity_check: "Continuity check",
  cross_doc_review: "Cross-doc review",
  // Tavily operations
  web_research: "Web research",
  // Inngest operations
  job_start: "Job started",
  job_complete: "Job completed",
  chapter_start: "Chapter started",
  chapter_complete: "Chapter completed",
};

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return "Never";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatOperationName(op: string): string {
  return (
    OPERATION_LABELS[op] ??
    op.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function ServiceCard({ svc }: { svc: ServiceUsage }) {
  const [open, setOpen] = useState(false);
  const config = SERVICE_CONFIG[svc.service] ?? {
    icon: Zap,
    color: "text-gray-600 dark:text-gray-400",
    bgColor: "bg-gray-100 dark:bg-gray-900/40",
  };
  const Icon = config.icon;
  const hasOps = svc.operations.length > 0;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="rounded-lg border overflow-hidden">
        <CollapsibleTrigger asChild>
          <button className="w-full p-3 space-y-2 hover:bg-accent/50 transition-colors text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={cn("rounded-md p-1.5", config.bgColor)}>
                  <Icon className={cn("h-3.5 w-3.5", config.color)} />
                </div>
                <span className="text-sm font-medium">{svc.display_name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge
                  variant="secondary"
                  className={cn(
                    "text-[10px] px-1.5 py-0",
                    svc.total_calls > 0
                      ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {svc.total_calls > 0
                    ? `${svc.total_calls} calls`
                    : "No activity"}
                </Badge>
                {hasOps && (
                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 text-muted-foreground transition-transform",
                      open && "rotate-90"
                    )}
                  />
                )}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Calls</p>
                <p className="font-semibold">{formatNumber(svc.total_calls)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Tokens</p>
                <p className="font-semibold">
                  {formatNumber(svc.total_tokens)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Last used</p>
                <p className="font-semibold flex items-center gap-0.5">
                  {svc.last_used && (
                    <Clock className="h-2.5 w-2.5 text-muted-foreground" />
                  )}
                  {formatRelativeTime(svc.last_used)}
                </p>
              </div>
            </div>
            {svc.service === "gemini" && svc.total_tokens > 0 && (
              <div className="flex gap-3 text-[10px] text-muted-foreground pt-0.5">
                <span>Prompt: {formatNumber(svc.prompt_tokens)}</span>
                <span>Completion: {formatNumber(svc.completion_tokens)}</span>
              </div>
            )}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          {hasOps && (
            <div className="border-t bg-muted/30 px-3 py-2 space-y-1.5">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Operations
              </p>
              {svc.operations.map((op) => (
                <div
                  key={op.operation}
                  className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-0"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        config.bgColor.replace("bg-", "bg-").replace("/40", "")
                      )}
                    />
                    <span className="text-muted-foreground">
                      {formatOperationName(op.operation)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span>{op.calls}x</span>
                    {op.total_tokens > 0 && (
                      <span className="tabular-nums">
                        {formatNumber(op.total_tokens)} tok
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export function UsageStats() {
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [period, setPeriod] = useState("month");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get<UsageData>(`/usage?period=${period}`).then(({ data }) => {
      if (data) setUsage(data);
      setLoading(false);
    });
  }, [period]);

  const tokenLimit = 100_000;
  const tokensUsed = usage?.totals.total_tokens ?? 0;
  const percentage = Math.min(Math.round((tokensUsed / tokenLimit) * 100), 100);

  return (
    <Card className="row-span-2">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-blue-600" />
            Usage Monitor
          </CardTitle>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="h-7 w-[110px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Today</SelectItem>
              <SelectItem value="week">This week</SelectItem>
              <SelectItem value="month">This month</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Token budget */}
        <div>
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-muted-foreground">Token budget</span>
            <span className="font-medium text-xs">
              {formatNumber(tokensUsed)} / {formatNumber(tokenLimit)}
            </span>
          </div>
          <Progress
            value={percentage}
            className={cn(
              "h-2",
              percentage > 90 && "[&>div]:bg-red-500",
              percentage > 70 && percentage <= 90 && "[&>div]:bg-amber-500"
            )}
          />
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-muted-foreground">
              {percentage}% used{" "}
              {usage?.period.label ? `\u00B7 ${usage.period.label}` : ""}
            </p>
            {(usage?.totals.total_calls ?? 0) > 0 && (
              <p className="text-xs text-muted-foreground">
                {usage?.totals.total_calls} total calls
              </p>
            )}
          </div>
        </div>

        <Separator />

        {/* Per-service breakdown */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            External Services
          </p>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-lg bg-muted/50 animate-pulse"
                />
              ))}
            </div>
          ) : (
            (usage?.services ?? []).map((svc) => (
              <ServiceCard key={svc.service} svc={svc} />
            ))
          )}
        </div>

        <Separator />

        {/* Summary stats */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-2xl font-bold">{usage?.totals.doc_count ?? 0}</p>
            <p className="text-xs text-muted-foreground">Docs created</p>
          </div>
          <div>
            <p className="text-2xl font-bold">
              {usage?.totals.section_count ?? 0}
            </p>
            <p className="text-xs text-muted-foreground">Sections generated</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

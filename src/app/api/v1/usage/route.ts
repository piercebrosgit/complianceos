import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";

export interface OperationBreakdown {
  operation: string;
  model_id: string;
  calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface ServiceUsageSummary {
  service: string;
  display_name: string;
  total_calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  last_used: string | null;
  operations: OperationBreakdown[];
}

export interface UsageResponse {
  services: ServiceUsageSummary[];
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

export async function GET(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Get user's org
  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!membership) {
    logger.warn("Usage GET: no organization found", { userId: user.id });
    return NextResponse.json(
      { error: "No organization found" },
      { status: 400 }
    );
  }

  // Parse optional period filter (default: current month)
  const { searchParams } = new URL(request.url);
  const periodParam = searchParams.get("period") ?? "month";

  const now = new Date();
  let periodStart: Date;
  let periodLabel: string;

  switch (periodParam) {
    case "day":
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      periodLabel = "Today";
      break;
    case "week": {
      const dayOfWeek = now.getDay();
      periodStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - dayOfWeek
      );
      periodLabel = "This week";
      break;
    }
    case "all":
      periodStart = new Date(0);
      periodLabel = "All time";
      break;
    case "month":
    default:
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      periodLabel = "This month";
      break;
  }

  const periodStartISO = periodStart.toISOString();
  const periodEndISO = now.toISOString();

  // Fetch usage logs for the period
  const { data: logs, error: logsError } = await supabase
    .from("usage_logs")
    .select("model_id, prompt_tokens, completion_tokens, operation, created_at")
    .eq("org_id", membership.org_id)
    .gte("created_at", periodStartISO);

  if (logsError) {
    logger.error("Usage GET: database error", {
      message: logsError.message,
      code: logsError.code,
    });
    return NextResponse.json({ error: logsError.message }, { status: 500 });
  }

  // Aggregate by service category with per-operation breakdown
  const serviceMap = new Map<
    string,
    {
      display_name: string;
      total_calls: number;
      prompt_tokens: number;
      completion_tokens: number;
      last_used: string | null;
      operations: Map<
        string,
        {
          model_id: string;
          calls: number;
          prompt_tokens: number;
          completion_tokens: number;
        }
      >;
    }
  >();

  // Initialize known services
  const knownServices: Record<string, string> = {
    gemini: "Google Gemini",
    tavily: "Tavily Search",
    inngest: "Inngest Jobs",
  };

  for (const [key, name] of Object.entries(knownServices)) {
    serviceMap.set(key, {
      display_name: name,
      total_calls: 0,
      prompt_tokens: 0,
      completion_tokens: 0,
      last_used: null,
      operations: new Map(),
    });
  }

  // Categorize logs by service using model_id prefix convention
  for (const log of logs ?? []) {
    let serviceKey: string;
    const modelId = log.model_id ?? "";
    if (modelId.startsWith("gemini")) {
      serviceKey = "gemini";
    } else if (modelId.startsWith("tavily")) {
      serviceKey = "tavily";
    } else if (modelId.startsWith("inngest")) {
      serviceKey = "inngest";
    } else {
      serviceKey = modelId;
      if (!serviceMap.has(serviceKey)) {
        serviceMap.set(serviceKey, {
          display_name: modelId,
          total_calls: 0,
          prompt_tokens: 0,
          completion_tokens: 0,
          last_used: null,
          operations: new Map(),
        });
      }
    }

    const entry = serviceMap.get(serviceKey)!;
    entry.total_calls += 1;
    entry.prompt_tokens += log.prompt_tokens ?? 0;
    entry.completion_tokens += log.completion_tokens ?? 0;
    if (!entry.last_used || log.created_at > entry.last_used) {
      entry.last_used = log.created_at;
    }

    // Track per-operation breakdown
    const opKey = log.operation ?? "unknown";
    if (!entry.operations.has(opKey)) {
      entry.operations.set(opKey, {
        model_id: modelId,
        calls: 0,
        prompt_tokens: 0,
        completion_tokens: 0,
      });
    }
    const op = entry.operations.get(opKey)!;
    op.calls += 1;
    op.prompt_tokens += log.prompt_tokens ?? 0;
    op.completion_tokens += log.completion_tokens ?? 0;
  }

  // Build response
  const services: ServiceUsageSummary[] = Array.from(serviceMap.entries()).map(
    ([service, stats]) => ({
      service,
      display_name: stats.display_name,
      total_calls: stats.total_calls,
      prompt_tokens: stats.prompt_tokens,
      completion_tokens: stats.completion_tokens,
      total_tokens: stats.prompt_tokens + stats.completion_tokens,
      last_used: stats.last_used,
      operations: Array.from(stats.operations.entries())
        .map(([operation, opStats]) => ({
          operation,
          model_id: opStats.model_id,
          calls: opStats.calls,
          prompt_tokens: opStats.prompt_tokens,
          completion_tokens: opStats.completion_tokens,
          total_tokens: opStats.prompt_tokens + opStats.completion_tokens,
        }))
        .sort((a, b) => b.calls - a.calls),
    })
  );

  // Get doc + section counts
  const { data: docs } = await supabase
    .from("documents")
    .select("id")
    .eq("org_id", membership.org_id);

  const { count: sectionCount } = await supabase
    .from("document_sections")
    .select("*", { count: "exact", head: true })
    .eq("org_id", membership.org_id);

  const totalCalls = services.reduce((s, svc) => s + svc.total_calls, 0);
  const totalTokens = services.reduce((s, svc) => s + svc.total_tokens, 0);

  const response: UsageResponse = {
    services,
    totals: {
      total_calls: totalCalls,
      total_tokens: totalTokens,
      doc_count: docs?.length ?? 0,
      section_count: sectionCount ?? 0,
    },
    period: {
      start: periodStartISO,
      end: periodEndISO,
      label: periodLabel,
    },
  };

  logger.info("Usage GET: fetched usage summary", {
    orgId: membership.org_id,
    period: periodParam,
    totalCalls,
    totalTokens,
  });

  return NextResponse.json({ data: response });
}

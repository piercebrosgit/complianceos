import { createAdminClient } from "@/lib/supabase/admin";

export interface UsageLogEntry {
  org_id: string;
  user_id: string;
  model_id: string;
  prompt_tokens?: number;
  completion_tokens?: number;
  operation: string;
  job_id?: string;
  job_step_id?: string;
}

/**
 * Log a usage event to the usage_logs table.
 * Uses the admin client (service role) so it works from both
 * API routes and Inngest background functions.
 *
 * This is fire-and-forget — failures are logged but never thrown,
 * so callers don't fail due to usage tracking issues.
 */
export async function logUsage(entry: UsageLogEntry): Promise<void> {
  try {
    const supabase = createAdminClient();
    await supabase.from("usage_logs").insert({
      org_id: entry.org_id,
      user_id: entry.user_id,
      model_id: entry.model_id,
      prompt_tokens: entry.prompt_tokens ?? 0,
      completion_tokens: entry.completion_tokens ?? 0,
      operation: entry.operation,
      job_id: entry.job_id ?? null,
      job_step_id: entry.job_step_id ?? null,
    });
  } catch (err) {
    console.error("[usage-logger] Failed to log usage:", err);
  }
}

/**
 * Context passed through to enable automatic usage logging.
 * Callers provide this so the Gemini wrapper can log after each call.
 */
export interface UsageContext {
  org_id: string;
  user_id: string;
  operation: string;
  job_id?: string;
  job_step_id?: string;
}

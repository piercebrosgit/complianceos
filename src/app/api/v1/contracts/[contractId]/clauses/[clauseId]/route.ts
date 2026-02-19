import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateClauseSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ contractId: string; clauseId: string }> }
) {
  try {
    const { contractId, clauseId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = updateClauseSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    // Verify clause belongs to contract
    const { data: existing } = await supabase
      .from("contract_clauses")
      .select("id")
      .eq("id", clauseId)
      .eq("contract_id", contractId)
      .single();

    if (!existing) {
      return notFound("Clause");
    }

    const updatePayload: Record<string, unknown> = {
      ...parsed.data,
      updated_at: new Date().toISOString(),
    };

    // Set reviewed_by if accepting/rejecting
    if (
      parsed.data.status &&
      ["accepted", "rejected", "counter_proposed"].includes(parsed.data.status)
    ) {
      updatePayload.reviewed_by = user.id;
    }

    const { data, error } = await supabase
      .from("contract_clauses")
      .update(updatePayload)
      .eq("id", clauseId)
      .select()
      .single();

    if (error) {
      logger.error("PATCH clause failed", {
        clauseId,
        contractId,
        message: error.message,
      });
      return serverError(error, "PATCH clause failed");
    }

    logger.info("Clause updated", { clauseId, status: parsed.data.status });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH clause failed");
  }
}

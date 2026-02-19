import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  try {
    const { policyId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    // Fetch the policy to validate status
    const { data: policy, error: policyError } = await supabase
      .from("policies")
      .select("*")
      .eq("id", policyId)
      .single();

    if (policyError || !policy) {
      return notFound("Policy");
    }

    if (policy.status !== "in_review") {
      logger.warn("Approve — invalid status", {
        policyId,
        currentStatus: policy.status,
      });
      return badRequest(
        `Policy must be in 'in_review' status to approve. Current status: ${policy.status}`
      );
    }

    // Update policy status to approved
    const { data: updatedPolicy, error: updateError } = await supabase
      .from("policies")
      .update({
        status: "approved",
        updated_at: new Date().toISOString(),
      })
      .eq("id", policyId)
      .select()
      .single();

    if (updateError) {
      return serverError(updateError, "Approve — failed to update policy status");
    }

    // Update the active review to approved
    const now = new Date().toISOString();
    const { error: reviewError } = await supabase
      .from("policy_reviews")
      .update({
        status: "approved",
        completed_at: now,
        updated_at: now,
      })
      .eq("policy_id", policyId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1);

    if (reviewError) {
      logger.warn("Approve — failed to update review record", {
        policyId,
        error: reviewError.message,
      });
    }

    logger.info("Policy approved", { policyId, approvedBy: user.id });
    return NextResponse.json({ data: updatedPolicy });
  } catch (err) {
    return serverError(err, "Approve policy failed");
  }
}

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

    if (policy.status !== "approved") {
      logger.warn("Publish — invalid status", {
        policyId,
        currentStatus: policy.status,
      });
      return badRequest(
        `Policy must be in 'approved' status to publish. Current status: ${policy.status}`
      );
    }

    const now = new Date().toISOString();
    const reviewCycleDays = policy.review_cycle_days ?? 365;
    const nextReviewAt = new Date();
    nextReviewAt.setDate(nextReviewAt.getDate() + reviewCycleDays);

    const { data: updatedPolicy, error: updateError } = await supabase
      .from("policies")
      .update({
        status: "published",
        version: (policy.version ?? 0) + 1,
        published_at: now,
        last_reviewed_at: now,
        next_review_at: nextReviewAt.toISOString(),
        updated_at: now,
      })
      .eq("id", policyId)
      .select()
      .single();

    if (updateError) {
      return serverError(updateError, "Publish — failed to update policy");
    }

    logger.info("Policy published", {
      policyId,
      version: updatedPolicy.version,
      publishedBy: user.id,
    });
    return NextResponse.json({ data: updatedPolicy });
  } catch (err) {
    return serverError(err, "Publish policy failed");
  }
}

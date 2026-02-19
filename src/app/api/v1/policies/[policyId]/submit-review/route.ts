import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createReviewSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  request: NextRequest,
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

    if (policy.status !== "draft" && policy.status !== "needs_update") {
      logger.warn("Submit review — invalid status", {
        policyId,
        currentStatus: policy.status,
      });
      return badRequest(
        `Policy must be in 'draft' or 'needs_update' status to submit for review. Current status: ${policy.status}`
      );
    }

    // Parse optional body for reviewer_id override
    let reviewerId = policy.reviewer_id;
    try {
      const body = await request.json();
      const parsed = createReviewSchema.safeParse(body);
      if (parsed.success && parsed.data.reviewer_id) {
        reviewerId = parsed.data.reviewer_id;
      }
    } catch {
      // No body or invalid JSON — use policy's default reviewer
    }

    if (!reviewerId) {
      return badRequest("No reviewer assigned. Provide reviewer_id in the request body or set it on the policy.");
    }

    // Update policy status to in_review
    const { error: updateError } = await supabase
      .from("policies")
      .update({
        status: "in_review",
        updated_at: new Date().toISOString(),
      })
      .eq("id", policyId);

    if (updateError) {
      return serverError(updateError, "Submit review — failed to update policy status");
    }

    // Create a policy_reviews record
    const { data: review, error: reviewError } = await supabase
      .from("policy_reviews")
      .insert({
        policy_id: policyId,
        reviewer_id: reviewerId,
        status: "pending",
        review_type: "manual" as const,
        initiated_by: user.id,
      })
      .select()
      .single();

    if (reviewError) {
      return serverError(reviewError, "Submit review — failed to create review record");
    }

    logger.info("Policy submitted for review", {
      policyId,
      reviewId: review.id,
      reviewerId,
    });
    return NextResponse.json({ data: review }, { status: 201 });
  } catch (err) {
    return serverError(err, "Submit review failed");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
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

    if (policy.status !== "in_review") {
      logger.warn("Request changes — invalid status", {
        policyId,
        currentStatus: policy.status,
      });
      return badRequest(
        `Policy must be in 'in_review' status to request changes. Current status: ${policy.status}`
      );
    }

    // Parse optional summary from body
    let summary: string | undefined;
    try {
      const body = await request.json();
      if (body.summary && typeof body.summary === "string") {
        summary = body.summary;
      }
    } catch {
      // No body or invalid JSON — proceed without summary
    }

    // Update policy status back to draft
    const { data: updatedPolicy, error: updateError } = await supabase
      .from("policies")
      .update({
        status: "draft",
        updated_at: new Date().toISOString(),
      })
      .eq("id", policyId)
      .select()
      .single();

    if (updateError) {
      return serverError(updateError, "Request changes — failed to update policy status");
    }

    // Update the active review to changes_requested
    const now = new Date().toISOString();
    const reviewUpdate: Record<string, unknown> = {
      status: "changes_requested",
      completed_at: now,
      updated_at: now,
    };
    if (summary) {
      reviewUpdate.summary = summary;
    }

    const { error: reviewError } = await supabase
      .from("policy_reviews")
      .update(reviewUpdate)
      .eq("policy_id", policyId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1);

    if (reviewError) {
      logger.warn("Request changes — failed to update review record", {
        policyId,
        error: reviewError.message,
      });
    }

    logger.info("Policy changes requested", {
      policyId,
      requestedBy: user.id,
      summary: summary ?? "(none)",
    });
    return NextResponse.json({ data: updatedPolicy });
  } catch (err) {
    return serverError(err, "Request changes failed");
  }
}

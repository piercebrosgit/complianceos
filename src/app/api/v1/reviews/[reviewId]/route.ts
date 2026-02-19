import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateReviewSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const { reviewId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("PATCH review request", { reviewId, body });

    const parsed = updateReviewSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH review validation failed", {
        reviewId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const updatePayload: Record<string, unknown> = { ...parsed.data };

    // Set completed_at when status indicates completion
    if (
      parsed.data.status === "approved" ||
      parsed.data.status === "changes_requested" ||
      parsed.data.status === "rejected"
    ) {
      updatePayload.completed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("policy_reviews")
      .update(updatePayload)
      .eq("id", reviewId)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH review database error");
    }

    if (!data) {
      return notFound("Review");
    }

    logger.info("Review updated", { reviewId, status: parsed.data.status });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH review failed");
  }
}

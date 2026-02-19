import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { z } from "zod";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

const resolveCommentSchema = z.object({
  is_resolved: z.boolean(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string; commentId: string }> }
) {
  try {
    const { reviewId, commentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("PATCH review comment request", { reviewId, commentId, body });

    const parsed = resolveCommentSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH review comment validation failed", {
        reviewId,
        commentId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const updatePayload: Record<string, unknown> = {
      is_resolved: parsed.data.is_resolved,
    };

    if (parsed.data.is_resolved) {
      updatePayload.resolved_by = user.id;
    } else {
      updatePayload.resolved_by = null;
    }

    const { data, error } = await supabase
      .from("review_comments")
      .update(updatePayload)
      .eq("id", commentId)
      .eq("review_id", reviewId)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH review comment database error");
    }

    if (!data) {
      return notFound("Comment");
    }

    logger.info("Review comment updated", {
      commentId,
      reviewId,
      isResolved: parsed.data.is_resolved,
    });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH review comment failed");
  }
}

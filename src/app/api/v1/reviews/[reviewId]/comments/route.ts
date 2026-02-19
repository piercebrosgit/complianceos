import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createReviewCommentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const { reviewId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data, error } = await supabase
      .from("review_comments")
      .select(
        "*, profiles!review_comments_author_id_fkey(id, display_name)"
      )
      .eq("review_id", reviewId)
      .order("created_at", { ascending: true });

    if (error) {
      return serverError(error, "GET review comments failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET review comments failed");
  }
}

export async function POST(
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
    logger.info("POST review comment — request body", { reviewId, body });

    const parsed = createReviewCommentSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST review comment — validation failed", {
        reviewId,
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
      });
      return badRequest("Validation failed", details);
    }

    const { data, error } = await supabase
      .from("review_comments")
      .insert({
        ...parsed.data,
        review_id: reviewId,
        author_id: user.id,
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "POST review comment — db insert failed");
    }

    logger.info("POST review comment — created", {
      commentId: data.id,
      reviewId,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST review comment failed");
  }
}

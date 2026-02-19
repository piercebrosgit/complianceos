import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createReviewSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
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

    const { data, error } = await supabase
      .from("policy_reviews")
      .select(
        "*, profiles!policy_reviews_reviewer_id_fkey(id, display_name), profiles!policy_reviews_initiated_by_fkey(id, display_name)"
      )
      .eq("policy_id", policyId)
      .order("created_at", { ascending: false });

    if (error) {
      return serverError(error, "GET policy reviews failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET policy reviews failed");
  }
}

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

    const body = await request.json();
    logger.info("POST policy review — request body", { policyId, body });

    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST policy review — validation failed", {
        policyId,
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
      });
      return badRequest("Validation failed", details);
    }

    const { data, error } = await supabase
      .from("policy_reviews")
      .insert({
        ...parsed.data,
        review_type: parsed.data.review_type ?? "manual",
        policy_id: policyId,
        initiated_by: user.id,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "POST policy review — db insert failed");
    }

    logger.info("POST policy review — created", {
      reviewId: data.id,
      policyId,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST policy review failed");
  }
}

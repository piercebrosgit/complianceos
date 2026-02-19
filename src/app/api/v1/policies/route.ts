import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createPolicySchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest("No organization found");
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const departmentId = searchParams.get("department_id");
    const domain = searchParams.get("domain");
    const ownerId = searchParams.get("owner_id");
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
    const offset = Number(searchParams.get('offset')) || 0;

    let query = supabase
      .from("policies")
      .select(
        "*, departments(name), profiles!policies_owner_id_fkey(id, display_name)",
        { count: 'exact' }
      )
      .eq("org_id", membership.org_id)
      .order("updated_at", { ascending: false });

    if (status) {
      query = query.eq("status", status as "draft" | "in_review" | "approved" | "published" | "needs_update" | "retired");
    }
    if (departmentId) {
      query = query.eq("department_id", departmentId);
    }
    if (domain) {
      query = query.eq("domain", domain);
    }
    if (ownerId) {
      query = query.eq("owner_id", ownerId);
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);

    if (error) {
      return serverError(error, "GET /api/v1/policies");
    }

    return NextResponse.json({ data, total: count });
  } catch (err) {
    return serverError(err, "GET policies failed");
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("POST /api/v1/policies — request body", { body });

    const parsed = createPolicySchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST /api/v1/policies — validation failed", {
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
        receivedKeys: Object.keys(body),
      });
      return badRequest("Validation failed", details);
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      logger.warn("POST /api/v1/policies — no organization found", {
        userId: user.id,
      });
      return badRequest("No organization found");
    }

    const reviewCycleDays = parsed.data.review_cycle_days ?? 365;
    const nextReviewAt = new Date();
    nextReviewAt.setDate(nextReviewAt.getDate() + reviewCycleDays);

    const { data, error } = await supabase
      .from("policies")
      .insert({
        ...parsed.data,
        owner_id: user.id,
        org_id: membership.org_id,
        status: "draft",
        version: 1,
        next_review_at: nextReviewAt.toISOString(),
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "POST /api/v1/policies — db insert failed");
    }

    logger.info("POST /api/v1/policies — created", {
      policyId: data.id,
      title: data.title,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST policies failed");
  }
}

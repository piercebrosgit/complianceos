import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ departmentId: string }> }
) {
  try {
    const { departmentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("department_id", departmentId);

    if (error) {
      logger.api(
        "GET",
        `/api/v1/departments/${departmentId}/members`,
        500,
        { error: error.message }
      );
      return serverError(error, "GET department members failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET department members failed");
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ departmentId: string }> }
) {
  try {
    const { departmentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest("No organization found");
    }

    // Admin-only check
    if (!["owner", "admin"].includes(membership.role)) {
      logger.warn("POST department member — forbidden", {
        userId: user.id,
        role: membership.role,
      });
      return NextResponse.json(
        { error: "Forbidden: admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const userId = body.user_id;

    if (!userId || typeof userId !== "string") {
      return badRequest("user_id is required");
    }

    // Verify department exists in the user's org
    const { data: dept } = await supabase
      .from("departments")
      .select("id")
      .eq("id", departmentId)
      .eq("org_id", membership.org_id)
      .single();

    if (!dept) {
      return notFound("Department");
    }

    // Update the profile's department_id
    const { data, error } = await supabase
      .from("profiles")
      .update({ department_id: departmentId })
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      logger.error("POST department member — db update failed", {
        departmentId,
        userId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "POST department member failed");
    }

    if (!data) {
      return notFound("User");
    }

    logger.info("User added to department", { departmentId, userId });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST department member failed");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ departmentId: string }> }
) {
  try {
    const { departmentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest("No organization found");
    }

    // Admin-only check
    if (!["owner", "admin"].includes(membership.role)) {
      logger.warn("DELETE department member — forbidden", {
        userId: user.id,
        role: membership.role,
      });
      return NextResponse.json(
        { error: "Forbidden: admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const targetUserId = searchParams.get("user_id");

    if (!targetUserId) {
      return badRequest("user_id query parameter is required");
    }

    // Verify the user is actually in this department before removing
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, department_id")
      .eq("id", targetUserId)
      .eq("department_id", departmentId)
      .single();

    if (!profile) {
      return notFound("User is not in this department");
    }

    // Set department_id to null
    const { data, error } = await supabase
      .from("profiles")
      .update({ department_id: null })
      .eq("id", targetUserId)
      .select()
      .single();

    if (error) {
      logger.error("DELETE department member — db update failed", {
        departmentId,
        targetUserId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "DELETE department member failed");
    }

    logger.info("User removed from department", {
      departmentId,
      userId: targetUserId,
    });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "DELETE department member failed");
  }
}

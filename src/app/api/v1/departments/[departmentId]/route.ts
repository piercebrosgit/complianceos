import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateDepartmentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, conflict, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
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
      logger.warn("PATCH department — forbidden", {
        userId: user.id,
        role: membership.role,
      });
      return NextResponse.json(
        { error: "Forbidden: admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    logger.info("PATCH department request", { departmentId, body });

    const parsed = updateDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH department validation failed", {
        departmentId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: existing } = await supabase
      .from("departments")
      .select("id")
      .eq("id", departmentId)
      .eq("org_id", membership.org_id)
      .single();

    if (!existing) {
      return notFound("Department");
    }

    const { data, error } = await supabase
      .from("departments")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", departmentId)
      .select()
      .single();

    if (error) {
      logger.error("PATCH department database error", {
        departmentId,
        message: error.message,
        code: error.code,
      });
      return serverError(error, "PATCH department failed");
    }

    logger.info("Department updated", { departmentId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH department failed");
  }
}

export async function DELETE(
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
      logger.warn("DELETE department — forbidden", {
        userId: user.id,
        role: membership.role,
      });
      return NextResponse.json(
        { error: "Forbidden: admin access required" },
        { status: 403 }
      );
    }

    // Verify department exists in the user's org
    const { data: existing } = await supabase
      .from("departments")
      .select("id")
      .eq("id", departmentId)
      .eq("org_id", membership.org_id)
      .single();

    if (!existing) {
      return notFound("Department");
    }

    // Check if any policies reference this department
    const { data: policies, error: policiesError } = await supabase
      .from("policies")
      .select("id")
      .eq("department_id", departmentId)
      .limit(1);

    if (policiesError) {
      logger.error("DELETE department — failed to check policies", {
        departmentId,
        error: policiesError.message,
      });
      return serverError(policiesError, "DELETE department — failed to check policies");
    }

    if (policies && policies.length > 0) {
      return conflict("Cannot delete department: policies still reference it. Reassign or remove them first.");
    }

    const { error } = await supabase
      .from("departments")
      .delete()
      .eq("id", departmentId);

    if (error) {
      logger.error("DELETE department database error", {
        departmentId,
        message: error.message,
        code: error.code,
      });
      return serverError(error, "DELETE department failed");
    }

    logger.info("Department deleted", { departmentId });
    return NextResponse.json({
      data: { id: departmentId, deleted: true },
    });
  } catch (err) {
    return serverError(err, "DELETE department failed");
  }
}

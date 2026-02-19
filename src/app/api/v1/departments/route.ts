import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createDepartmentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET() {
  try {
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

    const { data, error } = await supabase
      .from("departments")
      .select("*")
      .eq("org_id", membership.org_id)
      .order("name", { ascending: true });

    if (error) {
      logger.api("GET", "/api/v1/departments", 500, { error: error.message });
      return serverError(error, "GET departments failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET departments failed");
  }
}

export async function POST(request: NextRequest) {
  try {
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
      logger.warn("POST /api/v1/departments — forbidden", {
        userId: user.id,
        role: membership.role,
      });
      return NextResponse.json(
        { error: "Forbidden: admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    logger.info("POST /api/v1/departments — request body", { body });

    const parsed = createDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST /api/v1/departments — validation failed", {
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
        receivedKeys: Object.keys(body),
      });
      return badRequest("Validation failed", details);
    }

    const { data, error } = await supabase
      .from("departments")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
      })
      .select()
      .single();

    if (error) {
      logger.error("POST /api/v1/departments — db insert failed", {
        error: error.message,
        code: error.code,
      });
      return serverError(error, "POST departments failed");
    }

    logger.info("POST /api/v1/departments — created", {
      departmentId: data.id,
      name: data.name,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST departments failed");
  }
}

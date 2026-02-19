import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createChangeSourceSchema } from "@/lib/schemas";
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

    if (!membership)
      return badRequest("No organization found");

    const { data, error } = await supabase
      .from("change_sources")
      .select("*")
      .eq("org_id", membership.org_id)
      .order("created_at", { ascending: false });

    if (error) {
      return serverError(error, "GET change sources failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET change sources failed");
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

    if (!membership)
      return badRequest("No organization found");

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    logger.info("POST change source — request body", { body });

    const parsed = createChangeSourceSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST change source — validation failed", {
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
      });
      return badRequest("Validation failed", details);
    }

    const { data, error } = await supabase
      .from("change_sources")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      logger.error("POST change source — db insert failed", {
        error: error.message,
        code: error.code,
      });
      return serverError(error, "POST change source failed");
    }

    logger.info("POST change source — created", { sourceId: data.id });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST change source failed");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createChangeEventSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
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

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const severity = searchParams.get("severity");
    const eventType = searchParams.get("event_type");
    const sourceId = searchParams.get("source_id");
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    let query = supabase
      .from("change_events")
      .select("*", { count: "exact" })
      .eq("org_id", membership.org_id);

    if (status) query = query.eq("status", status as "new" | "acknowledged" | "in_progress" | "resolved" | "dismissed");
    if (severity) query = query.eq("severity", severity as "critical" | "high" | "medium" | "low" | "informational");
    if (eventType) query = query.eq("event_type", eventType as "regulatory_update" | "legal_change" | "industry_standard" | "internal_change" | "vendor_change" | "org_restructure");
    if (sourceId) query = query.eq("source_id", sourceId);

    query = query
      .order("detected_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      return serverError(error, "GET change events failed");
    }

    return NextResponse.json({ data, count });
  } catch (err) {
    return serverError(err, "GET change events failed");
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

    const body = await request.json();
    logger.info("POST change event — request body", { body });

    const parsed = createChangeEventSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST change event — validation failed", {
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
      });
      return badRequest("Validation failed", details);
    }

    const { data, error } = await supabase
      .from("change_events")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
        status: "new",
        detected_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      logger.error("POST change event — db insert failed", {
        error: error.message,
        code: error.code,
      });
      return serverError(error, "POST change event failed");
    }

    logger.info("POST change event — created", { changeId: data.id });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST change event failed");
  }
}

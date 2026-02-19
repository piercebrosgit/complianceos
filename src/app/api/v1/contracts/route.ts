import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createContractSchema } from "@/lib/schemas";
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
    const contractType = searchParams.get("type");
    const status = searchParams.get("status");
    const expiringWithinDays = searchParams.get("expiring_within_days");
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
    const offset = Number(searchParams.get('offset')) || 0;

    let query = supabase
      .from("contracts")
      .select(
        "*, profiles!contracts_owner_id_fkey(id, display_name), departments(id, name)",
        { count: 'exact' }
      )
      .eq("org_id", membership.org_id)
      .order("updated_at", { ascending: false });

    if (contractType) {
      query = query.eq("contract_type", contractType as "client" | "third_party" | "employee" | "contractor" | "nda" | "sla" | "dpa" | "other");
    }
    if (status) {
      query = query.eq("status", status as "draft" | "negotiation" | "pending_signature" | "active" | "expired" | "terminated" | "renewed");
    }
    if (expiringWithinDays) {
      const days = parseInt(expiringWithinDays, 10);
      if (!isNaN(days)) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + days);
        query = query
          .in("status", ["active", "renewed"])
          .lte("expiration_date", futureDate.toISOString().split("T")[0])
          .gte("expiration_date", new Date().toISOString().split("T")[0]);
      }
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);

    if (error) {
      logger.api("GET", "/api/v1/contracts", 500, { error: error.message });
      return serverError(error, "GET /api/v1/contracts");
    }

    return NextResponse.json({ data, total: count });
  } catch (err) {
    return serverError(err, "GET contracts failed");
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
    logger.info("POST /api/v1/contracts — request body", { body });

    const parsed = createContractSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("POST /api/v1/contracts — validation failed", {
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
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
      return badRequest("No organization found");
    }

    const { data, error } = await supabase
      .from("contracts")
      .insert({
        ...parsed.data,
        owner_id: user.id,
        org_id: membership.org_id,
        status: "draft",
      })
      .select()
      .single();

    if (error) {
      logger.error("POST /api/v1/contracts — db insert failed", {
        error: error.message,
        code: error.code,
      });
      return serverError(error, "POST /api/v1/contracts — db insert failed");
    }

    logger.info("POST /api/v1/contracts — created", {
      contractId: data.id,
      title: data.title,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST contracts failed");
  }
}

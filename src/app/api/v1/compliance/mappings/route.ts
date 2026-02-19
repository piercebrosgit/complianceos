import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createComplianceMappingSchema } from "@/lib/schemas";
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

    if (!membership) return badRequest("No organization found");

    const { searchParams } = new URL(request.url);
    const standardId = searchParams.get("standard_id");
    const policyId = searchParams.get("policy_id");
    const controlId = searchParams.get("control_id");
    const coverageStatus = searchParams.get("coverage_status");

    let query = supabase
      .from("compliance_mappings")
      .select("*")
      .eq("org_id", membership.org_id)
      .order("control_id", { ascending: true });

    if (standardId) query = query.eq("standard_id", standardId);
    if (policyId) query = query.eq("policy_id", policyId);
    if (controlId) query = query.eq("control_id", controlId);
    if (coverageStatus) query = query.eq("coverage_status", coverageStatus as "full" | "partial" | "none" | "not_applicable" | "compensating");

    const { data, error } = await query;

    if (error) {
      logger.error("GET compliance mappings failed", { error: error.message });
      return serverError(error, "GET compliance mappings failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET compliance mappings failed");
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
    const parsed = createComplianceMappingSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) return badRequest("No organization found");

    const { data, error } = await supabase
      .from("compliance_mappings")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
        assessed_by: user.id,
        last_assessed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      logger.error("POST compliance mapping failed", { error: error.message });
      return serverError(error, "POST compliance mapping failed");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST compliance mapping failed");
  }
}

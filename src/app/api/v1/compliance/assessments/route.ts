import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createComplianceAssessmentSchema } from "@/lib/schemas";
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
    const framework = searchParams.get("framework");
    const limit = parseInt(searchParams.get("limit") ?? "20", 10);

    let query = supabase
      .from("compliance_assessments")
      .select("*")
      .eq("org_id", membership.org_id)
      .order("assessment_date", { ascending: false })
      .limit(Math.min(limit, 100));

    if (framework) query = query.eq("framework", framework);

    const { data, error } = await query;

    if (error) {
      logger.error("GET compliance assessments failed", {
        error: error.message,
      });
      return serverError(error, "GET compliance assessments failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET compliance assessments failed");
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
    const parsed = createComplianceAssessmentSchema.safeParse(body);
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

    // Compute snapshot from current mappings
    let query = supabase
      .from("compliance_mappings")
      .select("*")
      .eq("org_id", membership.org_id);

    if (parsed.data.standard_id) {
      query = query.eq("standard_id", parsed.data.standard_id);
    }

    const { data: mappings } = await query;

    const all = mappings ?? [];
    const total = all.length;
    const full = all.filter((m) => m.coverage_status === "full").length;
    const partial = all.filter((m) => m.coverage_status === "partial").length;
    const compensating = all.filter(
      (m) => m.coverage_status === "compensating"
    ).length;
    const notApplicable = all.filter(
      (m) => m.coverage_status === "not_applicable"
    ).length;
    const gaps = all.filter((m) => m.coverage_status === "none").length;

    const applicable = total - notApplicable;
    const score =
      applicable > 0
        ? Math.round(
            ((full * 1.0 + partial * 0.5 + compensating * 0.75) / applicable) *
              100
          )
        : 0;

    const controlScores = all.map((m) => ({
      control_id: m.control_id,
      control_title: m.control_title,
      coverage_status: m.coverage_status,
      policy_id: m.policy_id,
    }));

    const { data, error } = await supabase
      .from("compliance_assessments")
      .insert({
        org_id: membership.org_id,
        framework: parsed.data.framework,
        standard_id: parsed.data.standard_id ?? null,
        assessment_type: parsed.data.assessment_type ?? "manual",
        assessment_date: new Date().toISOString(),
        overall_score: score,
        total_controls: total,
        covered_controls: full,
        partial_controls: partial,
        compensating_controls: compensating,
        not_applicable_controls: notApplicable,
        gap_count: gaps,
        control_scores: controlScores,
        assessor_id: user.id,
        notes: parsed.data.notes ?? null,
      })
      .select()
      .single();

    if (error) {
      logger.error("POST compliance assessment failed", {
        error: error.message,
      });
      return serverError(error, "POST compliance assessment failed");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST compliance assessment failed");
  }
}

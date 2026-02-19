import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { COMPLIANCE_FRAMEWORKS } from "@/lib/constants/compliance-frameworks";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET() {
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

    // Fetch all non-retired policies for the org
    const { data: policies, error } = await supabase
      .from("policies")
      .select("id, domain, compliance_frameworks, status")
      .eq("org_id", membership.org_id)
      .neq("status", "retired");

    if (error) {
      logger.error("GET compliance score failed", {
        error: error.message,
      });
      return serverError(error, "GET compliance score failed");
    }

    // Build a set of covered domain-framework pairs
    const coveredPairs = new Set<string>();
    (policies ?? []).forEach((p) => {
      if (p.domain && p.compliance_frameworks) {
        (p.compliance_frameworks as string[]).forEach((fwId) => {
          coveredPairs.add(`${p.domain}::${fwId}`);
        });
      }
    });

    // Compute per-framework scores
    let totalApplicable = 0;
    let totalCovered = 0;

    const frameworkScores: {
      framework_id: string;
      framework_label: string;
      total_domains: number;
      covered_domains: number;
      percentage: number;
    }[] = [];

    for (const fw of COMPLIANCE_FRAMEWORKS) {
      const total = fw.domains.length;
      const covered = fw.domains.filter((domain) =>
        coveredPairs.has(`${domain}::${fw.id}`)
      ).length;

      totalApplicable += total;
      totalCovered += covered;

      frameworkScores.push({
        framework_id: fw.id,
        framework_label: fw.label,
        total_domains: total,
        covered_domains: covered,
        percentage: total > 0 ? Math.round((covered / total) * 100) : 0,
      });
    }

    const overallPercentage =
      totalApplicable > 0
        ? Math.round((totalCovered / totalApplicable) * 100)
        : 0;

    // Control-level scoring: query compliance_mappings for control-level data
    const { data: mappings } = await supabase
      .from("compliance_mappings")
      .select("standard_id, control_id, coverage_status")
      .eq("org_id", membership.org_id);

    let controlLevelPercentage: number | undefined;
    const hasControlData = (mappings ?? []).length > 0;

    if (hasControlData) {
      const allMappings = mappings!;
      const controlTotal = allMappings.length;
      const controlFull = allMappings.filter((m) => m.coverage_status === "full").length;
      const controlPartial = allMappings.filter((m) => m.coverage_status === "partial").length;
      const controlCompensating = allMappings.filter((m) => m.coverage_status === "compensating").length;
      const controlNA = allMappings.filter((m) => m.coverage_status === "not_applicable").length;
      const controlApplicable = controlTotal - controlNA;

      controlLevelPercentage = controlApplicable > 0
        ? Math.round(((controlFull * 1.0 + controlPartial * 0.5 + controlCompensating * 0.75) / controlApplicable) * 100)
        : 0;

      // Enrich framework scores with control-level data
      for (const fwScore of frameworkScores) {
        (fwScore as Record<string, unknown>).has_control_data = allMappings.length > 0;
      }
    }

    return NextResponse.json({
      data: {
        overall_percentage: overallPercentage,
        total_applicable: totalApplicable,
        total_covered: totalCovered,
        frameworks: frameworkScores,
        control_level_percentage: controlLevelPercentage,
        has_control_data: hasControlData,
      },
    });
  } catch (err) {
    return serverError(err, "GET compliance score failed");
  }
}

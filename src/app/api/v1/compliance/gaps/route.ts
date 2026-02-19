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
      .select("id, title, domain, compliance_frameworks, status")
      .eq("org_id", membership.org_id)
      .neq("status", "retired");

    if (error) {
      logger.error("GET compliance gaps failed", {
        error: error.message,
      });
      return serverError(error, "GET compliance gaps failed");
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

    // For each framework, find domains that are required but not covered
    // Transform into flat array matching ComplianceGap type: { framework, domain, requirement, description }
    const domainGaps: {
      framework: string;
      domain: string;
      requirement: string;
      description: string;
    }[] = [];

    for (const fw of COMPLIANCE_FRAMEWORKS) {
      const missingDomains = fw.domains.filter(
        (domain) => !coveredPairs.has(`${domain}::${fw.id}`)
      );

      for (const domain of missingDomains) {
        domainGaps.push({
          framework: fw.label,
          domain,
          requirement: `${fw.label} — ${domain}`,
          description: `No policy covers the "${domain}" domain for ${fw.label}.`,
        });
      }
    }

    // Control-level gaps: mappings with coverage_status = 'none'
    const { data: controlGapMappings } = await supabase
      .from("compliance_mappings")
      .select("control_id, control_title, standard_id")
      .eq("org_id", membership.org_id)
      .eq("coverage_status", "none");

    const controlGaps = (controlGapMappings ?? []).map((m) => ({
      framework: "Control Gap",
      domain: m.control_id,
      requirement: m.control_title ?? m.control_id,
      description: `Control "${m.control_title ?? m.control_id}" has no coverage.`,
    }));

    return NextResponse.json({ data: [...domainGaps, ...controlGaps] });
  } catch (err) {
    return serverError(err, "GET compliance gaps failed");
  }
}

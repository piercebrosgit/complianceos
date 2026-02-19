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
      logger.error("GET compliance coverage failed", {
        error: error.message,
      });
      return serverError(error, "GET compliance coverage failed");
    }

    // Collect unique domains from policies
    const domainSet = new Set<string>();
    (policies ?? []).forEach((p) => {
      if (p.domain) domainSet.add(p.domain);
    });
    const domains = Array.from(domainSet).sort();

    // Collect framework IDs
    const frameworks = COMPLIANCE_FRAMEWORKS.map((f) => ({
      id: f.id,
      label: f.label,
    }));

    // Build coverage matrix: for each domain x framework, list the covering policies
    const cells: Record<
      string,
      Record<string, { covered: boolean; policies: { id: string; title: string; status: string }[] }>
    > = {};

    for (const domain of domains) {
      cells[domain] = {};
      for (const fw of frameworks) {
        const coveringPolicies = (policies ?? []).filter(
          (p) =>
            p.domain === domain &&
            p.compliance_frameworks &&
            (p.compliance_frameworks as string[]).includes(fw.id)
        );
        cells[domain][fw.id] = {
          covered: coveringPolicies.length > 0,
          policies: coveringPolicies.map((p) => ({
            id: p.id,
            title: p.title,
            status: p.status,
          })),
        };
      }
    }

    return NextResponse.json({ data: { domains, frameworks, cells } });
  } catch (err) {
    return serverError(err, "GET compliance coverage failed");
  }
}

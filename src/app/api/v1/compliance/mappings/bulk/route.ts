import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { bulkCreateComplianceMappingsSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = bulkCreateComplianceMappingsSchema.safeParse(body);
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

    const rows = parsed.data.mappings.map((m) => ({
      ...m,
      org_id: membership.org_id,
      assessed_by: user.id,
      last_assessed_at: new Date().toISOString(),
    }));

    const { data, error } = await supabase
      .from("compliance_mappings")
      .upsert(rows, {
        onConflict: "org_id,COALESCE(policy_id,'00000000-0000-0000-0000-000000000000'::uuid),COALESCE(document_id,'00000000-0000-0000-0000-000000000000'::uuid),control_id",
      })
      .select();

    if (error) {
      logger.error("POST bulk compliance mappings failed", {
        error: error.message,
      });
      return serverError(error, "POST bulk compliance mappings failed");
    }

    return NextResponse.json(
      { data, count: data?.length ?? 0 },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, "POST bulk compliance mappings failed");
  }
}

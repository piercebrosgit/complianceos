import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ sourceId: string }> }
) {
  try {
    const { sourceId } = await params;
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

    // Verify source belongs to user's org
    const { data: source, error: sourceError } = await supabase
      .from("change_sources")
      .select("id, org_id")
      .eq("id", sourceId)
      .eq("org_id", membership.org_id)
      .single();

    if (sourceError || !source) {
      return notFound("Source");
    }

    // Stub: update last_scanned_at (actual scanning to be implemented later)
    const { data, error } = await supabase
      .from("change_sources")
      .update({ last_scanned_at: new Date().toISOString() })
      .eq("id", sourceId)
      .select()
      .single();

    if (error) {
      logger.error("POST scan source — db update failed", {
        sourceId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "POST scan source failed");
    }

    // Fire Inngest event for background scanning
    await inngest.send({
      name: "knowledgebase/source.scan",
      data: { sourceId, orgId: membership.org_id },
    });

    logger.info("POST scan source — scan triggered", { sourceId });
    return NextResponse.json({ data, message: "Scan triggered" });
  } catch (err) {
    return serverError(err, "POST scan source failed");
  }
}

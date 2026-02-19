import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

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
      .select("org_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership)
      return badRequest("No organization found");

    const body = await request.json();
    const regulationUpdateId = body.regulation_update_id;

    if (!regulationUpdateId || typeof regulationUpdateId !== "string") {
      return badRequest("regulation_update_id is required");
    }

    await inngest.send({
      name: "knowledgebase/suggest-updates",
      data: {
        regulationUpdateId,
        orgIds: [membership.org_id],
      },
    });

    logger.info("Suggest-updates triggered", {
      regulationUpdateId,
      orgId: membership.org_id,
    });
    return NextResponse.json({ message: "Suggest updates triggered" });
  } catch (err) {
    return serverError(err, "POST suggest-updates failed");
  }
}

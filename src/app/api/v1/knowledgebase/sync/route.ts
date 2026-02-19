import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, serverError } from "@/lib/utils/api-errors";

export async function POST() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    // Check admin role
    const { data: membership } = await supabase
      .from("org_members")
      .select("role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fire both sync events
    await inngest.send([
      { name: "knowledgebase/regulations.sync", data: {} },
      { name: "knowledgebase/standards.sync", data: {} },
    ]);

    logger.info("Knowledgebase sync triggered", { userId: user.id });
    return NextResponse.json({ message: "Sync triggered for regulations and standards" });
  } catch (err) {
    return serverError(err, "POST knowledgebase sync failed");
  }
}

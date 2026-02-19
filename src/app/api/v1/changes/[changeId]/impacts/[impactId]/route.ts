import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateChangeImpactSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ changeId: string; impactId: string }> }
) {
  try {
    const { changeId, impactId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const body = await request.json();
    logger.info("PATCH change impact request", { changeId, impactId, body });

    const parsed = updateChangeImpactSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH change impact validation failed", {
        changeId,
        impactId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("change_impacts")
      .update({
        action_taken: parsed.data.action_taken,
        action_by: user.id,
        action_at: new Date().toISOString(),
      })
      .eq("id", impactId)
      .eq("change_event_id", changeId)
      .select()
      .single();

    if (error) {
      logger.error("PATCH change impact database error", {
        changeId,
        impactId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "PATCH change impact failed");
    }

    if (!data) {
      return notFound("Impact");
    }

    logger.info("Change impact updated", {
      impactId,
      changeId,
      actionTaken: parsed.data.action_taken,
    });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH change impact failed");
  }
}

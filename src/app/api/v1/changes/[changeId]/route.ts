import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateChangeEventSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ changeId: string }> }
) {
  try {
    const { changeId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data, error } = await supabase
      .from("change_events")
      .select("*, change_impacts(*, policies(id, title, status))")
      .eq("id", changeId)
      .single();

    if (error) {
      return serverError(error, "GET change event failed");
    }

    if (!data) {
      return notFound("Change event");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET change event failed");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ changeId: string }> }
) {
  try {
    const { changeId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const body = await request.json();
    logger.info("PATCH change event request", { changeId, body });

    const parsed = updateChangeEventSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH change event validation failed", {
        changeId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const updatePayload: Record<string, unknown> = { ...parsed.data };

    // Set acknowledged_by when acknowledging
    if (parsed.data.status === "acknowledged") {
      updatePayload.acknowledged_by = user.id;
    }

    // Set resolved_at when resolving
    if (parsed.data.status === "resolved") {
      updatePayload.resolved_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("change_events")
      .update(updatePayload)
      .eq("id", changeId)
      .select()
      .single();

    if (error) {
      logger.error("PATCH change event database error", {
        changeId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "PATCH change event failed");
    }

    if (!data) {
      return notFound("Change event");
    }

    logger.info("Change event updated", {
      changeId,
      status: parsed.data.status,
    });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH change event failed");
  }
}

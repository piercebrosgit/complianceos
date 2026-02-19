import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateChangeSourceSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  request: NextRequest,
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

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    logger.info("PATCH change source request", { sourceId, body });

    const parsed = updateChangeSourceSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH change source validation failed", {
        sourceId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("change_sources")
      .update(parsed.data)
      .eq("id", sourceId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      logger.error("PATCH change source database error", {
        sourceId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "PATCH change source failed");
    }

    if (!data) {
      return notFound("Source");
    }

    logger.info("Change source updated", { sourceId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH change source failed");
  }
}

export async function DELETE(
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

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { error } = await supabase
      .from("change_sources")
      .delete()
      .eq("id", sourceId)
      .eq("org_id", membership.org_id);

    if (error) {
      logger.error("DELETE change source database error", {
        sourceId,
        error: error.message,
        code: error.code,
      });
      return serverError(error, "DELETE change source failed");
    }

    logger.info("Change source deleted", { sourceId });
    return NextResponse.json({ data: { id: sourceId, deleted: true } });
  } catch (err) {
    return serverError(err, "DELETE change source failed");
  }
}

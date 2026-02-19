import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ notificationId: string }> }
) {
  try {
    const { notificationId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH notification read failed");
    }

    if (!data) {
      return notFound("Notification");
    }

    logger.info("Notification marked as read", { notificationId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH notification read failed");
  }
}

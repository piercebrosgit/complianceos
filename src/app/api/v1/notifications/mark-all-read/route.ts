import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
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

    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false)
      .select();

    if (error) {
      return serverError(error, "POST mark-all-read failed");
    }

    logger.info("All notifications marked as read", {
      userId: user.id,
      count: data?.length ?? 0,
    });
    return NextResponse.json({
      data: { updated: data?.length ?? 0 },
    });
  } catch (err) {
    return serverError(err, "POST mark-all-read failed");
  }
}

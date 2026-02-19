import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateNotificationPrefsSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data, error } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id);

    if (error) {
      return serverError(error, "GET notification preferences failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET notification preferences failed");
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const body = await request.json();
    logger.info("PUT notification preferences — request body", { body });

    const parsed = updateNotificationPrefsSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.flatten();
      logger.warn("PUT notification preferences — validation failed", {
        fieldErrors: details.fieldErrors,
        formErrors: details.formErrors,
      });
      return badRequest("Validation failed", details);
    }

    // Upsert each preference
    const upsertRows = parsed.data.preferences.map((pref) => ({
      user_id: user.id,
      notification_type: pref.notification_type,
      in_app: pref.in_app,
      email: pref.email,
      email_frequency: pref.email_frequency,
    }));

    const { data, error } = await supabase
      .from("notification_preferences")
      .upsert(upsertRows, {
        onConflict: "user_id,notification_type",
      })
      .select();

    if (error) {
      logger.error("PUT notification preferences — db upsert failed", {
        error: error.message,
        code: error.code,
      });
      return serverError(error, "PUT notification preferences failed");
    }

    logger.info("Notification preferences updated", {
      userId: user.id,
      count: upsertRows.length,
    });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PUT notification preferences failed");
  }
}

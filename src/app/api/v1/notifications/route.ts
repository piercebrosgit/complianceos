import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, serverError } from "@/lib/utils/api-errors";
import { logger } from "@/lib/utils/logger";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const searchParams = request.nextUrl.searchParams;
    const isRead = searchParams.get("is_read");
    const type = searchParams.get("type");
    const limit = parseInt(searchParams.get("limit") || "50", 10);

    let query = supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id);

    if (isRead !== null) {
      query = query.eq("is_read", isRead === "true");
    }
    if (type) {
      query = query.eq("type", type);
    }

    query = query
      .order("created_at", { ascending: false })
      .limit(limit);

    const { data, error } = await query;

    if (error) {
      // Table may not exist yet — return empty list gracefully
      logger.warn("GET /notifications query error, returning empty", {
        code: error.code,
        message: error.message,
      });
      return NextResponse.json({ data: [] });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    return serverError(err, "GET notifications failed");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));
    const offset = (page - 1) * limit;

    const { data, error, count } = await supabase
      .from("regulation_updates")
      .select("*, regulations(id, name, short_code), standards(id, name, short_code)", { count: "exact" })
      .order("detected_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return serverError(error, "GET knowledgebase updates failed");
    }

    return NextResponse.json({
      data,
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    });
  } catch (err) {
    return serverError(err, "GET knowledgebase updates failed");
  }
}

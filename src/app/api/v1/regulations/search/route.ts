import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    if (!q || q.trim().length < 2) {
      return badRequest("Query parameter 'q' must be at least 2 characters");
    }

    const pattern = `%${q}%`;

    const { data, error } = await supabase
      .from("regulations")
      .select("*")
      .or(`name.ilike.${pattern},short_code.ilike.${pattern},summary.ilike.${pattern}`)
      .order("name", { ascending: true })
      .limit(50);

    if (error) {
      return serverError(error, "GET regulations search failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET regulations search failed");
  }
}

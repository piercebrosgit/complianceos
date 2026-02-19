import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, serverError } from "@/lib/utils/api-errors";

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
      .from("change_impacts")
      .select("*, policies(id, title, status, domain)")
      .eq("change_event_id", changeId);

    if (error) {
      return serverError(error, "GET change impacts failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET change impacts failed");
  }
}

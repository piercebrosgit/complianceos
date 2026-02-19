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

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership)
      return badRequest("No organization found");

    const { searchParams } = new URL(request.url);
    const monthsParam = searchParams.get("months");
    const months = monthsParam ? parseInt(monthsParam, 10) : 12;

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startDateStr = startDate.toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("risk_snapshots")
      .select("*")
      .eq("org_id", membership.org_id)
      .gte("snapshot_date", startDateStr)
      .order("snapshot_date", { ascending: true });

    if (error) {
      return serverError(error, "Failed to fetch risk snapshots");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET /api/v1/risks/snapshots error");
  }
}

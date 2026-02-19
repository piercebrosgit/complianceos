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

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const resourceType = searchParams.get("resource_type");
    const resourceId = searchParams.get("resource_id");
    const userId = searchParams.get("user_id");
    const action = searchParams.get("action");
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    const orgId = membership.org_id;

    // Build a shared filter helper so count + data queries stay in sync
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    function applyFilters(q: any) {
      let filtered = q.eq("org_id", orgId);
      if (resourceType) filtered = filtered.eq("resource_type", resourceType);
      if (resourceId) filtered = filtered.eq("resource_id", resourceId);
      if (userId) filtered = filtered.eq("user_id", userId);
      if (action) filtered = filtered.ilike("action", `%${action}%`);
      return filtered;
    }

    // Total count for pagination
    const { count } = await applyFilters(
      supabase.from("audit_log").select("*", { count: "exact", head: true })
    );

    // Paginated data
    const { data, error } = await applyFilters(
      supabase.from("audit_log").select("*")
    )
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return serverError(error, "GET audit log failed");
    }

    return NextResponse.json({ data, total: count ?? 0 });
  } catch (err) {
    return serverError(err, "GET audit log failed");
  }
}

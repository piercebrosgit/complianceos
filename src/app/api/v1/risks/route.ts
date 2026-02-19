import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createRiskSchema } from "@/lib/schemas";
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
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const ownerId = searchParams.get("owner_id");
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
    const offset = Number(searchParams.get('offset')) || 0;

    let query = supabase
      .from("risk_register")
      .select("*", { count: 'exact' })
      .eq("org_id", membership.org_id);

    if (category) {
      query = query.eq(
        "category",
        category as
          | "operational"
          | "compliance"
          | "security"
          | "financial"
          | "strategic"
          | "vendor"
          | "legal"
      );
    }

    if (status) {
      query = query.eq("status", status as "open" | "mitigating" | "accepted" | "transferred" | "closed");
    }

    if (ownerId) {
      query = query.eq("owner_id", ownerId);
    }

    const { data, error, count } = await query
      .order("risk_score", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return serverError(error, "Failed to fetch risks");
    }

    return NextResponse.json({ data, total: count });
  } catch (err) {
    return serverError(err, "GET /api/v1/risks error");
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const parsed = createRiskSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("risk_register")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to create risk");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST /api/v1/risks error");
  }
}

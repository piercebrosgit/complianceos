import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRegulationSchema } from "@/lib/schemas";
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
    const jurisdictionType = searchParams.get("jurisdiction_type");
    const jurisdiction = searchParams.get("jurisdiction");

    let query = supabase
      .from("regulations")
      .select("*")
      .order("name", { ascending: true });

    if (jurisdictionType) {
      query = query.eq(
        "jurisdiction_type",
        jurisdictionType as "federal" | "state" | "international" | "industry"
      );
    }
    if (jurisdiction) {
      query = query.eq("jurisdiction", jurisdiction);
    }

    const { data, error } = await query;

    if (error) {
      return serverError(error, "GET regulations failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET regulations failed");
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

    // Check admin role
    const { data: membership } = await supabase
      .from("org_members")
      .select("role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createRegulationSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    // Use admin client since RLS blocks authenticated user writes
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("regulations")
      .insert(parsed.data)
      .select()
      .single();

    if (error) {
      return serverError(error, "POST regulation failed");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST regulation failed");
  }
}

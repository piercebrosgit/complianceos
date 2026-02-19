import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createVendorSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return unauthorized();
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership) {
      return badRequest("No organization membership found");
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const criticality = searchParams.get("criticality");
    const status = searchParams.get("status");
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
    const offset = Number(searchParams.get('offset')) || 0;

    let query = supabase
      .from("vendors")
      .select("*, departments(id, name)", { count: 'exact' })
      .eq("org_id", membership.org_id)
      .order("updated_at", { ascending: false });

    if (category) {
      query = query.eq(
        "category",
        category as "technology" | "cloud_infrastructure" | "saas" | "security" | "professional_services" | "financial" | "legal" | "hr" | "facilities" | "marketing" | "data_processing" | "other"
      );
    }
    if (criticality) {
      query = query.eq(
        "criticality",
        criticality as "critical" | "high" | "medium" | "low"
      );
    }
    if (status) {
      query = query.eq(
        "status",
        status as "active" | "under_review" | "approved" | "suspended" | "terminated"
      );
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);
    if (error) {
      return serverError(error, "Failed to fetch vendors");
    }

    return NextResponse.json({ data, total: count });
  } catch (err) {
    return serverError(err, "Unexpected error in GET /vendors");
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return unauthorized();
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership) {
      return badRequest("No organization membership found");
    }

    const body = await request.json();
    const parsed = createVendorSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("vendors")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to create vendor");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "Unexpected error in POST /vendors");
  }
}

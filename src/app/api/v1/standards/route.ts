import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStandardSchema } from "@/lib/schemas";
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
    const framework = searchParams.get("framework");
    const domain = searchParams.get("domain");

    let query = supabase
      .from("standards")
      .select("*")
      .order("name", { ascending: true });

    if (framework) {
      query = query.eq("framework", framework);
    }
    if (domain) {
      query = query.contains("domains", [domain]);
    }

    const { data, error } = await query;

    if (error) {
      return serverError(error, "GET standards failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET standards failed");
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
      .select("role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createStandardSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("standards")
      .insert(parsed.data)
      .select()
      .single();

    if (error) {
      return serverError(error, "POST standard failed");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST standard failed");
  }
}

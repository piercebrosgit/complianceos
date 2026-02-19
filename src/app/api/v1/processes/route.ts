import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createGrcProcessSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { searchParams } = new URL(request.url);
    const frequency = searchParams.get("frequency");
    const category = searchParams.get("category");
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
    const offset = Number(searchParams.get('offset')) || 0;

    let query = supabase
      .from("grc_processes")
      .select("*", { count: 'exact' })
      .eq("org_id", membership.org_id)
      .order("title", { ascending: true });

    if (frequency) query = query.eq("frequency", frequency as "daily" | "weekly" | "monthly" | "quarterly" | "semi_annual" | "annual");
    if (category) query = query.eq("category", category);

    const { data, error, count } = await query.range(offset, offset + limit - 1);
    if (error) {
      return serverError(error, "GET processes failed");
    }
    return NextResponse.json({ data, total: count });
  } catch (err) {
    return serverError(err, "GET processes failed");
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = createGrcProcessSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data, error } = await supabase
      .from("grc_processes")
      .insert({
        ...parsed.data,
        org_id: membership.org_id,
        owner_id: parsed.data.owner_id ?? user.id,
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "POST process failed");
    }
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST process failed");
  }
}

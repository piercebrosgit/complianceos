import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createQuestionnaireSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id, role").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
    const offset = Number(searchParams.get('offset')) || 0;

    let query = supabase
      .from("questionnaires")
      .select("*", { count: 'exact' })
      .eq("org_id", membership.org_id)
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status as "imported" | "in_progress" | "ai_review" | "human_review" | "submitted");

    const { data, error, count } = await query.range(offset, offset + limit - 1);
    if (error) {
      return serverError(error, "GET questionnaires failed");
    }
    return NextResponse.json({ data, total: count });
  } catch (err) {
    return serverError(err, "GET questionnaires failed");
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = createQuestionnaireSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: membership } = await supabase
      .from("org_members").select("org_id, role").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data, error } = await supabase
      .from("questionnaires")
      .insert({ ...parsed.data, org_id: membership.org_id, created_by: user.id })
      .select()
      .single();

    if (error) {
      return serverError(error, "POST questionnaire failed");
    }
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST questionnaire failed");
  }
}

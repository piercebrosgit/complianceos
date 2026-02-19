import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { bulkCreateQuestionnaireItemsSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ questionnaireId: string }> }) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data, error } = await supabase
      .from("questionnaire_items")
      .select("*")
      .eq("questionnaire_id", questionnaireId)
      .order("order_index", { ascending: true });

    if (error) {
      return serverError(error, "GET questionnaire items failed");
    }
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET questionnaire items failed");
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ questionnaireId: string }> }) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const body = await request.json();
    const parsed = bulkCreateQuestionnaireItemsSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const rows = parsed.data.items.map((item) => ({
      questionnaire_id: questionnaireId,
      ...item,
    }));

    const { data, error } = await supabase
      .from("questionnaire_items")
      .insert(rows)
      .select();

    if (error) {
      return serverError(error, "POST questionnaire items failed");
    }

    // Update total_items count
    await supabase
      .from("questionnaires")
      .update({ total_items: (data?.length ?? 0), updated_at: new Date().toISOString() })
      .eq("id", questionnaireId);

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST questionnaire items failed");
  }
}

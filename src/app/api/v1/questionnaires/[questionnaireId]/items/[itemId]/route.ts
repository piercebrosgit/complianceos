import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateQuestionnaireItemSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ questionnaireId: string; itemId: string }> }
) {
  try {
    const { questionnaireId, itemId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const body = await request.json();
    const parsed = updateQuestionnaireItemSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const updateData: Record<string, unknown> = { ...parsed.data, updated_at: new Date().toISOString() };
    // If answer is provided and status isn't explicitly set, mark as human_edited
    if (parsed.data.answer && !parsed.data.status) {
      updateData.status = 'human_edited';
    }

    const { data, error } = await supabase
      .from("questionnaire_items")
      .update(updateData)
      .eq("id", itemId)
      .eq("questionnaire_id", questionnaireId)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH questionnaire item failed");
    }

    // Update answered/approved counts on questionnaire
    const { data: counts } = await supabase
      .from("questionnaire_items")
      .select("status")
      .eq("questionnaire_id", questionnaireId);

    if (counts) {
      const answered = counts.filter((i) => i.status !== 'unanswered').length;
      await supabase
        .from("questionnaires")
        .update({ answered_items: answered, updated_at: new Date().toISOString() })
        .eq("id", questionnaireId);
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH questionnaire item failed");
  }
}

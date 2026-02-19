import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ questionnaireId: string }> }
) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    // Verify questionnaire exists and belongs to org
    const { data: questionnaire } = await supabase
      .from("questionnaires")
      .select("id, status")
      .eq("id", questionnaireId)
      .eq("org_id", membership.org_id)
      .single();

    if (!questionnaire) {
      return notFound("Questionnaire");
    }

    // Update status to ai_review
    await supabase
      .from("questionnaires")
      .update({ status: "ai_review", updated_at: new Date().toISOString() })
      .eq("id", questionnaireId);

    await inngest.send({
      name: "questionnaire/ai-answer.requested",
      data: {
        questionnaireId,
        orgId: membership.org_id,
        userId: user.id,
      },
    });

    return NextResponse.json({ success: true, message: "AI answering started" });
  } catch (err) {
    return serverError(err, "POST ai-answer failed");
  }
}

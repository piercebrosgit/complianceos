import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ questionnaireId: string }> }) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id, role").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data: questionnaire, error } = await supabase
      .from("questionnaires")
      .select("*")
      .eq("id", questionnaireId)
      .eq("org_id", membership.org_id)
      .single();

    if (error || !questionnaire) {
      return notFound("Questionnaire");
    }

    const { data: items } = await supabase
      .from("questionnaire_items")
      .select("*")
      .eq("questionnaire_id", questionnaireId)
      .order("order_index", { ascending: true });

    return NextResponse.json({ data: { ...questionnaire, items: items ?? [] } });
  } catch (err) {
    return serverError(err, "GET questionnaire detail failed");
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ questionnaireId: string }> }) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id, role").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const body = await request.json();
    const allowedFields: Record<string, unknown> = {};
    if (body.status) allowedFields.status = body.status;
    if (body.title) allowedFields.title = body.title;

    const { data, error } = await supabase
      .from("questionnaires")
      .update({ ...allowedFields, updated_at: new Date().toISOString() })
      .eq("id", questionnaireId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH questionnaire failed");
    }
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH questionnaire failed");
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ questionnaireId: string }> }) {
  try {
    const { questionnaireId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id, role").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    if (!['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const { error } = await supabase
      .from("questionnaires")
      .delete()
      .eq("id", questionnaireId)
      .eq("org_id", membership.org_id);

    if (error) {
      return serverError(error, "DELETE questionnaire failed");
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return serverError(err, "DELETE questionnaire failed");
  }
}

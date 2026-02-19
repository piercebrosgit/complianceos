import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateProcessRunSchema } from "@/lib/schemas";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ processId: string; runId: string }> }
) {
  try {
    const { runId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data, error } = await supabase
      .from("grc_process_runs")
      .select("*")
      .eq("id", runId)
      .eq("org_id", membership.org_id)
      .single();

    if (error || !data) {
      return notFound("Run");
    }
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET process run failed");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ processId: string; runId: string }> }
) {
  try {
    const { runId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const body = await request.json();
    const parsed = updateProcessRunSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const updateData: Record<string, unknown> = { ...parsed.data, updated_at: new Date().toISOString() };

    // If marking as completed, set completed_at and completed_by
    if (parsed.data.status === 'completed') {
      updateData.completed_at = new Date().toISOString();
      updateData.completed_by = user.id;
    }
    // If marking as in_progress, set started_at
    if (parsed.data.status === 'in_progress') {
      updateData.started_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("grc_process_runs")
      .update(updateData)
      .eq("id", runId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH process run failed");
    }
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH process run failed");
  }
}

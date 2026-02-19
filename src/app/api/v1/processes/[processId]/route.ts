import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateGrcProcessSchema } from "@/lib/schemas";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ processId: string }> }) {
  try {
    const { processId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const { data: process, error } = await supabase
      .from("grc_processes")
      .select("*")
      .eq("id", processId)
      .eq("org_id", membership.org_id)
      .single();

    if (error || !process) {
      return notFound("Process");
    }

    const { data: runs } = await supabase
      .from("grc_process_runs")
      .select("*")
      .eq("process_id", processId)
      .order("due_at", { ascending: false })
      .limit(20);

    return NextResponse.json({ data: { ...process, runs: runs ?? [] } });
  } catch (err) {
    return serverError(err, "GET process detail failed");
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ processId: string }> }) {
  try {
    const { processId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const body = await request.json();
    const parsed = updateGrcProcessSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("grc_processes")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", processId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH process failed");
    }
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH process failed");
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ processId: string }> }) {
  try {
    const { processId } = await params;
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
      .from("grc_processes")
      .delete()
      .eq("id", processId)
      .eq("org_id", membership.org_id);

    if (error) {
      return serverError(error, "DELETE process failed");
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return serverError(err, "DELETE process failed");
  }
}

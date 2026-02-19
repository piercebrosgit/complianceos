import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createProcessRunSchema } from "@/lib/schemas";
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

    const { data, error } = await supabase
      .from("grc_process_runs")
      .select("*")
      .eq("process_id", processId)
      .eq("org_id", membership.org_id)
      .order("due_at", { ascending: false });

    if (error) {
      return serverError(error, "GET process runs failed");
    }
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET process runs failed");
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ processId: string }> }) {
  try {
    const { processId } = await params;
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: membership } = await supabase
      .from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
    if (!membership) return badRequest("No organization found");

    const body = await request.json();
    const parsed = createProcessRunSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    // Get process to build initial checklist_state
    const { data: process } = await supabase
      .from("grc_processes")
      .select("checklist_template")
      .eq("id", processId)
      .eq("org_id", membership.org_id)
      .single();

    if (!process) {
      return notFound("Process");
    }

    const template = (process.checklist_template as Array<{ label: string }>) ?? [];
    const checklistState = template.map((t) => ({ label: t.label, checked: false }));

    const { data, error } = await supabase
      .from("grc_process_runs")
      .insert({
        process_id: processId,
        org_id: membership.org_id,
        period_label: parsed.data.period_label,
        due_at: parsed.data.due_at,
        checklist_state: checklistState,
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "POST process run failed");
    }
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST process run failed");
  }
}

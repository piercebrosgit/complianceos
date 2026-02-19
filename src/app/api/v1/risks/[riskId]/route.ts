import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateRiskSchema } from "@/lib/schemas";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ riskId: string }> }
) {
  try {
    const { riskId } = await params;

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership)
      return badRequest("No organization found");

    const { data, error } = await supabase
      .from("risk_register")
      .select("*")
      .eq("id", riskId)
      .eq("org_id", membership.org_id)
      .single();

    if (error) {
      return serverError(error, "Failed to fetch risk");
    }

    if (!data) {
      return notFound("Risk");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET /api/v1/risks/[riskId] error");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ riskId: string }> }
) {
  try {
    const { riskId } = await params;

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership)
      return badRequest("No organization found");

    // Check risk exists
    const { data: existing, error: fetchError } = await supabase
      .from("risk_register")
      .select("id")
      .eq("id", riskId)
      .eq("org_id", membership.org_id)
      .single();

    if (fetchError || !existing) {
      return notFound("Risk");
    }

    const body = await request.json();
    const parsed = updateRiskSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("risk_register")
      .update(parsed.data)
      .eq("id", riskId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to update risk");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH /api/v1/risks/[riskId] error");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ riskId: string }> }
) {
  try {
    const { riskId } = await params;

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership)
      return badRequest("No organization found");

    // Only admin or owner can delete
    if (membership.role !== "admin" && membership.role !== "owner") {
      return NextResponse.json(
        { error: "Only admin or owner can delete risks" },
        { status: 403 }
      );
    }

    // Check risk exists
    const { data: existing, error: fetchError } = await supabase
      .from("risk_register")
      .select("id")
      .eq("id", riskId)
      .eq("org_id", membership.org_id)
      .single();

    if (fetchError || !existing) {
      return notFound("Risk");
    }

    const { error } = await supabase
      .from("risk_register")
      .delete()
      .eq("id", riskId)
      .eq("org_id", membership.org_id);

    if (error) {
      return serverError(error, "Failed to delete risk");
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    return serverError(err, "DELETE /api/v1/risks/[riskId] error");
  }
}

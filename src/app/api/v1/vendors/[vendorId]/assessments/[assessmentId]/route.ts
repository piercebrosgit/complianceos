import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateVendorAssessmentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  request: NextRequest,
  {
    params,
  }: { params: Promise<{ vendorId: string; assessmentId: string }> }
) {
  try {
    const { vendorId, assessmentId } = await params;

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return unauthorized();
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership) {
      return badRequest("No organization membership found");
    }

    const { data, error } = await supabase
      .from("vendor_assessments")
      .select("*")
      .eq("id", assessmentId)
      .eq("vendor_id", vendorId)
      .eq("org_id", membership.org_id)
      .single();

    if (error) {
      logger.error("Failed to fetch vendor assessment", {
        error: error.message,
      });
      return notFound("Assessment");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Unexpected error in GET /vendors/[vendorId]/assessments/[assessmentId]");
  }
}

export async function PATCH(
  request: NextRequest,
  {
    params,
  }: { params: Promise<{ vendorId: string; assessmentId: string }> }
) {
  try {
    const { vendorId, assessmentId } = await params;

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return unauthorized();
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();
    if (!membership) {
      return badRequest("No organization membership found");
    }

    // Check assessment exists and belongs to org
    const { data: existing, error: fetchError } = await supabase
      .from("vendor_assessments")
      .select("id, status")
      .eq("id", assessmentId)
      .eq("vendor_id", vendorId)
      .eq("org_id", membership.org_id)
      .single();

    if (fetchError || !existing) {
      return notFound("Assessment");
    }

    const body = await request.json();
    const parsed = updateVendorAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const updateData: Record<string, unknown> = { ...parsed.data };

    // If status changes to completed, set completed_at
    if (
      parsed.data.status === "completed" &&
      existing.status !== "completed"
    ) {
      updateData.completed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("vendor_assessments")
      .update(updateData)
      .eq("id", assessmentId)
      .eq("vendor_id", vendorId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to update vendor assessment");
    }

    // If completed, also update the vendor's last_assessed_at
    if (
      parsed.data.status === "completed" &&
      existing.status !== "completed"
    ) {
      const { error: vendorUpdateError } = await supabase
        .from("vendors")
        .update({ last_assessed_at: new Date().toISOString() })
        .eq("id", vendorId)
        .eq("org_id", membership.org_id);

      if (vendorUpdateError) {
        logger.error("Failed to update vendor last_assessed_at", {
          error: vendorUpdateError.message,
        });
      }
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Unexpected error in PATCH /vendors/[vendorId]/assessments/[assessmentId]");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ vendorId: string }> }
) {
  try {
    const { vendorId } = await params;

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

    // Verify vendor exists and belongs to org
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("id")
      .eq("id", vendorId)
      .eq("org_id", membership.org_id)
      .single();

    if (vendorError || !vendor) {
      return notFound("Vendor");
    }

    // Create an initial assessment record
    const { data: assessment, error: assessmentError } = await supabase
      .from("vendor_assessments")
      .insert({
        vendor_id: vendorId,
        org_id: membership.org_id,
        assessed_by: user.id,
        assessment_type: "initial",
        status: "in_progress",
      })
      .select()
      .single();

    if (assessmentError || !assessment) {
      logger.error("Failed to create assessment for scan", {
        error: assessmentError?.message,
      });
      return serverError(assessmentError ?? new Error("Failed to create assessment record"), "Failed to create assessment for scan");
    }

    // Send Inngest event to trigger the website scan
    await inngest.send({
      name: "vendor/website-scan.requested",
      data: {
        vendorId,
        assessmentId: assessment.id,
        orgId: membership.org_id,
        userId: user.id,
      },
    });

    return NextResponse.json(
      {
        data: {
          assessmentId: assessment.id,
          message: "Website scan initiated",
        },
      },
      { status: 202 }
    );
  } catch (err) {
    return serverError(err, "Unexpected error in POST /vendors/[vendorId]/scan");
  }
}

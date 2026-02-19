import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createVendorAssessmentSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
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

    const { data, error } = await supabase
      .from("vendor_assessments")
      .select("*")
      .eq("vendor_id", vendorId)
      .eq("org_id", membership.org_id)
      .order("created_at", { ascending: false });

    if (error) {
      return serverError(error, "Failed to fetch vendor assessments");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Unexpected error in GET /vendors/[vendorId]/assessments");
  }
}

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

    const body = await request.json();
    const parsed = createVendorAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("vendor_assessments")
      .insert({
        ...parsed.data,
        vendor_id: vendorId,
        org_id: membership.org_id,
        assessed_by: user.id,
      })
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to create vendor assessment");
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "Unexpected error in POST /vendors/[vendorId]/assessments");
  }
}

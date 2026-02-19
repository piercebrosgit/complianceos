import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateVendorSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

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
      .from("vendors")
      .select("*, departments(id, name), contracts(id, title)")
      .eq("id", vendorId)
      .eq("org_id", membership.org_id)
      .single();

    if (error) {
      logger.error("Failed to fetch vendor", { error: error.message });
      return notFound("Vendor");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Unexpected error in GET /vendors/[vendorId]");
  }
}

export async function PATCH(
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

    // Check vendor exists and belongs to org
    const { data: existing, error: fetchError } = await supabase
      .from("vendors")
      .select("id")
      .eq("id", vendorId)
      .eq("org_id", membership.org_id)
      .single();

    if (fetchError || !existing) {
      return notFound("Vendor");
    }

    const body = await request.json();
    const parsed = updateVendorSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("vendors")
      .update(parsed.data)
      .eq("id", vendorId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to update vendor");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Unexpected error in PATCH /vendors/[vendorId]");
  }
}

export async function DELETE(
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

    // Only admin or owner can soft-delete vendors
    if (membership.role !== "admin" && membership.role !== "owner") {
      return NextResponse.json(
        { error: "Insufficient permissions. Admin or owner role required." },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from("vendors")
      .update({ status: "terminated" })
      .eq("id", vendorId)
      .eq("org_id", membership.org_id)
      .select()
      .single();

    if (error) {
      return serverError(error, "Failed to soft-delete vendor");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Unexpected error in DELETE /vendors/[vendorId]");
  }
}

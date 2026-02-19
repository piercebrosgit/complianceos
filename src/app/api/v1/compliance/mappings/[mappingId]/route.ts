import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateComplianceMappingSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ mappingId: string }> }
) {
  try {
    const { mappingId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data, error } = await supabase
      .from("compliance_mappings")
      .select("*")
      .eq("id", mappingId)
      .single();

    if (error || !data) {
      return notFound("Mapping");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET compliance mapping detail failed");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ mappingId: string }> }
) {
  try {
    const { mappingId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = updateComplianceMappingSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("compliance_mappings")
      .update({
        ...parsed.data,
        last_assessed_at: new Date().toISOString(),
        assessed_by: user.id,
      })
      .eq("id", mappingId)
      .select()
      .single();

    if (error) {
      logger.error("PATCH compliance mapping failed", {
        error: error.message,
      });
      return serverError(error, "PATCH compliance mapping failed");
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH compliance mapping failed");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ mappingId: string }> }
) {
  try {
    const { mappingId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    // Check admin role
    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json(
        { error: "Admin role required to delete mappings" },
        { status: 403 }
      );
    }

    const { error } = await supabase
      .from("compliance_mappings")
      .delete()
      .eq("id", mappingId);

    if (error) {
      logger.error("DELETE compliance mapping failed", {
        error: error.message,
      });
      return serverError(error, "DELETE compliance mapping failed");
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return serverError(err, "DELETE compliance mapping failed");
  }
}

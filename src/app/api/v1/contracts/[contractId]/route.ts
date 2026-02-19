import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateContractSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ contractId: string }> }
) {
  try {
    const { contractId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: contract, error } = await supabase
      .from("contracts")
      .select(
        "*, profiles!contracts_owner_id_fkey(id, display_name), departments(id, name), documents(id, title, status)"
      )
      .eq("id", contractId)
      .single();

    if (error || !contract) {
      if (error) {
        logger.error("Contract fetch failed", {
          contractId,
          message: error.message,
          code: error.code,
        });
      }
      return notFound("Contract");
    }

    return NextResponse.json({ data: contract });
  } catch (err) {
    return serverError(err, "GET contract failed");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ contractId: string }> }
) {
  try {
    const { contractId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("PATCH contract request", { contractId, body });

    const parsed = updateContractSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: existing } = await supabase
      .from("contracts")
      .select("id")
      .eq("id", contractId)
      .single();

    if (!existing) {
      return notFound("Contract");
    }

    const { data, error } = await supabase
      .from("contracts")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", contractId)
      .select()
      .single();

    if (error) {
      logger.error("PATCH contract database error", {
        contractId,
        message: error.message,
        code: error.code,
      });
      return serverError(error, "PATCH contract database error");
    }

    logger.info("Contract updated", { contractId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH contract failed");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ contractId: string }> }
) {
  try {
    const { contractId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: existing } = await supabase
      .from("contracts")
      .select("id")
      .eq("id", contractId)
      .single();

    if (!existing) {
      return notFound("Contract");
    }

    const { data, error } = await supabase
      .from("contracts")
      .update({ status: "terminated", updated_at: new Date().toISOString() })
      .eq("id", contractId)
      .select()
      .single();

    if (error) {
      logger.error("DELETE (terminate) contract database error", {
        contractId,
        message: error.message,
        code: error.code,
      });
      return serverError(error, "DELETE (terminate) contract database error");
    }

    logger.info("Contract soft-deleted (terminated)", { contractId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "DELETE contract failed");
  }
}

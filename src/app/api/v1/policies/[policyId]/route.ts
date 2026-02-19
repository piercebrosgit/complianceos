import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updatePolicySchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  try {
    const { policyId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: policy, error } = await supabase
      .from("policies")
      .select(
        "*, departments(name), profiles!policies_owner_id_fkey(id, display_name), policy_documents(*, documents(id, title, status, doc_type))"
      )
      .eq("id", policyId)
      .single();

    if (error || !policy) {
      if (error) {
        logger.error("Policy fetch failed", {
          policyId,
          message: error.message,
          code: error.code,
        });
      }
      return notFound("Policy");
    }

    return NextResponse.json({ data: policy });
  } catch (err) {
    return serverError(err, "GET policy failed");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  try {
    const { policyId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("PATCH policy request", { policyId, body });

    const parsed = updatePolicySchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH policy validation failed", {
        policyId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: existing } = await supabase
      .from("policies")
      .select("id")
      .eq("id", policyId)
      .single();

    if (!existing) {
      return notFound("Policy");
    }

    const { data, error } = await supabase
      .from("policies")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", policyId)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH policy database error");
    }

    logger.info("Policy updated", { policyId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH policy failed");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ policyId: string }> }
) {
  try {
    const { policyId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data: existing } = await supabase
      .from("policies")
      .select("id")
      .eq("id", policyId)
      .single();

    if (!existing) {
      return notFound("Policy");
    }

    const { data, error } = await supabase
      .from("policies")
      .update({ status: "retired", updated_at: new Date().toISOString() })
      .eq("id", policyId)
      .select()
      .single();

    if (error) {
      return serverError(error, "DELETE (retire) policy database error");
    }

    logger.info("Policy soft-deleted (retired)", { policyId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "DELETE policy failed");
  }
}

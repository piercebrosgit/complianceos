import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updatePolicyDocumentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ policyId: string; docId: string }> }
) {
  try {
    const { policyId, docId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("PATCH policy document request", { policyId, docId, body });

    const parsed = updatePolicyDocumentSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH policy document validation failed", {
        policyId,
        docId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data, error } = await supabase
      .from("policy_documents")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("policy_id", policyId)
      .eq("document_id", docId)
      .select()
      .single();

    if (error) {
      return serverError(error, "PATCH policy document database error");
    }

    if (!data) {
      return notFound("Policy document");
    }

    logger.info("Policy document updated", { policyId, docId });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH policy document failed");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ policyId: string; docId: string }> }
) {
  try {
    const { policyId, docId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { error } = await supabase
      .from("policy_documents")
      .delete()
      .eq("policy_id", policyId)
      .eq("document_id", docId);

    if (error) {
      return serverError(error, "DELETE policy document database error");
    }

    logger.info("Policy document removed", { policyId, docId });
    return NextResponse.json({
      data: { policy_id: policyId, document_id: docId, deleted: true },
    });
  } catch (err) {
    return serverError(err, "DELETE policy document failed");
  }
}

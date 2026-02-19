import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { addPolicyDocumentSchema } from "@/lib/schemas";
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

    const { data, error } = await supabase
      .from("policy_documents")
      .select("*, documents(id, title, status, doc_type, updated_at)")
      .eq("policy_id", policyId)
      .order("order_index", { ascending: true });

    if (error) {
      return serverError(error, `GET /api/v1/policies/${policyId}/documents`);
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "GET policy documents failed");
  }
}

export async function POST(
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
    logger.info("POST policy document request", { policyId, body });

    const parsed = addPolicyDocumentSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("POST policy document validation failed", {
        policyId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    // Verify policy exists
    const { data: policy } = await supabase
      .from("policies")
      .select("id, org_id")
      .eq("id", policyId)
      .single();

    if (!policy) {
      return notFound("Policy");
    }

    let documentId = parsed.data.document_id;

    // If no document_id but title provided, create a new document
    if (!documentId && parsed.data.title) {
      const { data: newDoc, error: docError } = await supabase
        .from("documents")
        .insert({
          title: parsed.data.title,
          org_id: policy.org_id,
          created_by: user.id,
          doc_type: "custom",
          status: "draft",
        })
        .select()
        .single();

      if (docError || !newDoc) {
        return serverError(docError ?? new Error("Failed to create document"), "Failed to create document for policy");
      }

      documentId = newDoc.id;
      logger.info("Created new document for policy", {
        policyId,
        documentId: newDoc.id,
      });
    }

    if (!documentId) {
      return badRequest("Either document_id or title must be provided");
    }

    const { data, error } = await supabase
      .from("policy_documents")
      .insert({
        policy_id: policyId,
        document_id: documentId!,
        document_role: parsed.data.document_role ?? "policy-statement",
        order_index: parsed.data.order_index ?? 0,
        is_required: parsed.data.is_required,
      })
      .select("*, documents(id, title, status, doc_type, updated_at)")
      .single();

    if (error) {
      return serverError(error, "POST policy document db insert failed");
    }

    logger.info("Policy document added", { policyId, documentId });
    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return serverError(err, "POST policy document failed");
  }
}

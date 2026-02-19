import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { unauthorized, serverError } from "@/lib/utils/api-errors";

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

    // Get document IDs associated with this policy
    const { data: policyDocs } = await supabase
      .from("policy_documents")
      .select("document_id")
      .eq("policy_id", policyId);

    const documentIds = (policyDocs ?? []).map((pd) => pd.document_id);

    // Fetch audit entries for the policy itself
    const { data: policyAudit, error: policyError } = await supabase
      .from("audit_log")
      .select("*")
      .eq("resource_type", "policy")
      .eq("resource_id", policyId)
      .order("created_at", { ascending: false });

    if (policyError) {
      return serverError(policyError, "GET policy audit — policy audit fetch failed");
    }

    // Fetch audit entries for associated documents
    let documentAudit: typeof policyAudit = [];
    if (documentIds.length > 0) {
      const { data: docAuditData, error: docError } = await supabase
        .from("audit_log")
        .select("*")
        .eq("resource_type", "document")
        .in("resource_id", documentIds)
        .order("created_at", { ascending: false });

      if (docError) {
        return serverError(docError, "GET policy audit — document audit fetch failed");
      }

      documentAudit = docAuditData ?? [];
    }

    // Merge and sort by created_at descending
    const allEntries = [...(policyAudit ?? []), ...documentAudit].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return NextResponse.json({ data: allEntries });
  } catch (err) {
    return serverError(err, "GET policy audit failed");
  }
}

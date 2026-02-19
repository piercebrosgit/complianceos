import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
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

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest("No organization found");
    }

    // Verify contract exists and belongs to org
    const { data: contract } = await supabase
      .from("contracts")
      .select("id, document_id")
      .eq("id", contractId)
      .eq("org_id", membership.org_id)
      .single();

    if (!contract) {
      return notFound("Contract");
    }

    await inngest.send({
      name: "contract/clauses.extract",
      data: {
        contractId,
        orgId: membership.org_id,
        userId: user.id,
      },
    });

    logger.info("Clause extraction triggered", { contractId });
    return NextResponse.json({ message: "Clause extraction started" });
  } catch (err) {
    return serverError(err, "Extract clauses trigger failed");
  }
}

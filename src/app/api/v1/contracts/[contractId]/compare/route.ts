import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { contractCompareSchema } from "@/lib/schemas";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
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
    const parsed = contractCompareSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return badRequest("No organization found");
    }

    // Verify contract exists
    const { data: contract } = await supabase
      .from("contracts")
      .select("id")
      .eq("id", contractId)
      .eq("org_id", membership.org_id)
      .single();

    if (!contract) {
      return notFound("Contract");
    }

    await inngest.send({
      name: "contract/compare.requested",
      data: {
        contractId,
        orgId: membership.org_id,
        userId: user.id,
        comparedAgainstType: parsed.data.compared_against_type,
        comparedAgainstId: parsed.data.compared_against_id,
        context: parsed.data.context,
      },
    });

    logger.info("Contract comparison triggered", { contractId });
    return NextResponse.json({ message: "Contract comparison started" });
  } catch (err) {
    return serverError(err, "Compare contract trigger failed");
  }
}

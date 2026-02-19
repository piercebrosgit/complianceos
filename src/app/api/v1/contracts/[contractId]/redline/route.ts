import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";
import { contractRedlineSchema } from "@/lib/schemas";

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

    const rawBody = await request.json().catch(() => ({}));
    const parsed = contractRedlineSchema.safeParse(rawBody);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }
    const body = parsed.data;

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
      name: "contract/redline.requested",
      data: {
        contractId,
        orgId: membership.org_id,
        userId: user.id,
        policyIds: body.policyIds,
        concerns: body.concerns,
      },
    });

    logger.info("Contract redline triggered", { contractId });
    return NextResponse.json({ message: "Contract redline analysis started" });
  } catch (err) {
    return serverError(err, "Redline contract trigger failed");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logger } from "@/lib/utils/logger";
import { unauthorized, notFound, serverError } from "@/lib/utils/api-errors";

export async function POST(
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

    // Verify policy exists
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
      .update({
        status: "retired",
        updated_at: new Date().toISOString(),
      })
      .eq("id", policyId)
      .select()
      .single();

    if (error) {
      return serverError(error, "Retire policy database error");
    }

    logger.info("Policy retired", { policyId, retiredBy: user.id });
    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "Retire policy failed");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { autoMapSchema } from "@/lib/schemas";
import { inngest } from "@/inngest/client";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = autoMapSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) return badRequest("No organization found");

    await inngest.send({
      name: "compliance/auto-map.requested",
      data: {
        standardId: parsed.data.standard_id,
        framework: parsed.data.framework,
        orgId: membership.org_id,
        userId: user.id,
      },
    });

    return NextResponse.json({
      message: "Auto-mapping started. You'll be notified when complete.",
    });
  } catch (err) {
    return serverError(err, "POST auto-map compliance failed");
  }
}

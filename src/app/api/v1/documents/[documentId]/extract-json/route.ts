import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { extractDocumentJsonSchema } from "@/lib/schemas";
import { inngest } from "@/inngest/client";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return unauthorized();

    const body = await request.json().catch(() => ({}));
    const parsed = extractDocumentJsonSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("Validation failed", parsed.error.flatten());
    }

    const { data: membership } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership)
      return badRequest("No organization found");

    await inngest.send({
      name: "compliance/extract-json.requested",
      data: {
        documentId,
        orgId: membership.org_id,
        userId: user.id,
        extractType: parsed.data.extract_type,
      },
    });

    return NextResponse.json({
      message: "Document extraction started. You'll be notified when complete.",
    });
  } catch (err) {
    return serverError(err, "POST extract-json failed");
  }
}

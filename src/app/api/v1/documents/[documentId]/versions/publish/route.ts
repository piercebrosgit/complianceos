import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { publishDocumentVersionSchema } from "@/lib/schemas";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  const { documentId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const body = await request.json();
  const parsed = publishDocumentVersionSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.flatten());
  }

  // Verify the version belongs to this document
  const { data: version } = await supabase
    .from("document_versions")
    .select("id, document_id")
    .eq("id", parsed.data.version_id)
    .eq("document_id", documentId)
    .single();

  if (!version) {
    return notFound("Version");
  }

  const { data, error } = await supabase
    .from("document_versions")
    .update({
      published_at: new Date().toISOString(),
      published_by: user.id,
    })
    .eq("id", parsed.data.version_id)
    .select()
    .single();

  if (error) {
    return serverError(error, "Publish version failed");
  }

  return NextResponse.json({ data });
}

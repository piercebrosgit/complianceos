import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createDocumentVersionSchema2 } from "@/lib/schemas";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  const { documentId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const { data, error } = await supabase
    .from("document_versions")
    .select("*")
    .eq("document_id", documentId)
    .order("created_at", { ascending: false });

  if (error) {
    return serverError(error, "GET versions failed");
  }

  return NextResponse.json({ data });
}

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
  const parsed = createDocumentVersionSchema2.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.flatten());
  }

  // Verify document exists
  const { data: doc } = await supabase
    .from("documents")
    .select("id, org_id")
    .eq("id", documentId)
    .single();

  if (!doc) {
    return notFound("Document");
  }

  // Build a section_version_map from current active versions
  const { data: sections } = await supabase
    .from("document_sections")
    .select("id, active_version_id")
    .eq("document_id", documentId);

  const sectionVersionMap: Record<string, string> = {};
  for (const s of sections ?? []) {
    if (s.active_version_id) {
      sectionVersionMap[s.id] = s.active_version_id;
    }
  }

  const { data, error } = await supabase
    .from("document_versions")
    .insert({
      document_id: documentId,
      org_id: doc.org_id,
      version_label: parsed.data.version_label,
      change_summary: parsed.data.change_summary ?? null,
      storage_path: "",
      section_version_map: sectionVersionMap,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    return serverError(error, "POST version failed");
  }

  return NextResponse.json({ data }, { status: 201 });
}

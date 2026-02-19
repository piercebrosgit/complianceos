import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateFolderSchema } from "@/lib/schemas";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ folderId: string }> }
) {
  const { folderId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const { data, error } = await supabase
    .from("document_folders")
    .select("*")
    .eq("id", folderId)
    .single();

  if (error || !data) {
    return notFound("Folder");
  }

  // Fetch documents in this folder
  const { data: documents } = await supabase
    .from("documents")
    .select("id, title, doc_type, status, categories, sensitivity, updated_at")
    .eq("folder_id", folderId)
    .order("updated_at", { ascending: false });

  return NextResponse.json({ data: { ...data, documents: documents ?? [] } });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ folderId: string }> }
) {
  const { folderId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const body = await request.json();
  const parsed = updateFolderSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.flatten());
  }

  const { data, error } = await supabase
    .from("document_folders")
    .update(parsed.data)
    .eq("id", folderId)
    .select()
    .single();

  if (error) {
    return serverError(error, "PATCH folder failed");
  }

  return NextResponse.json({ data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ folderId: string }> }
) {
  const { folderId } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  // Unset folder_id on documents before deleting
  await supabase
    .from("documents")
    .update({ folder_id: null })
    .eq("folder_id", folderId);

  const { error } = await supabase
    .from("document_folders")
    .delete()
    .eq("id", folderId);

  if (error) {
    return serverError(error, "DELETE folder failed");
  }

  return NextResponse.json({ data: { id: folderId, deleted: true } });
}

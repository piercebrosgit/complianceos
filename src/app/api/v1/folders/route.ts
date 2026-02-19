import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createFolderSchema } from "@/lib/schemas";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!membership)
    return badRequest("No organization found");

  const { data, error } = await supabase
    .from("document_folders")
    .select("*")
    .eq("org_id", membership.org_id)
    .order("name", { ascending: true });

  if (error) {
    return serverError(error, "GET folders failed");
  }

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const body = await request.json();
  const parsed = createFolderSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.flatten());
  }

  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!membership)
    return badRequest("No organization found");

  const { data, error } = await supabase
    .from("document_folders")
    .insert({
      ...parsed.data,
      org_id: membership.org_id,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    return serverError(error, "POST folder failed");
  }

  return NextResponse.json({ data }, { status: 201 });
}

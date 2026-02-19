import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createDocumentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
  const offset = Number(searchParams.get('offset')) || 0;

  const { data, error, count } = await supabase
    .from("documents")
    .select("*, projects(name)", { count: 'exact' })
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return serverError(error, "GET /api/v1/documents");
  }

  return NextResponse.json({ data, total: count });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const body = await request.json();
  logger.info("POST /api/v1/documents — request body", { body });

  const parsed = createDocumentSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.flatten();
    logger.warn("POST /api/v1/documents — validation failed", {
      fieldErrors: details.fieldErrors,
      formErrors: details.formErrors,
      receivedKeys: Object.keys(body),
      receivedValues: body,
    });
    return badRequest("Validation failed", details);
  }

  // Get user's org
  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  if (!membership) {
    logger.warn("POST /api/v1/documents — no organization found", {
      userId: user.id,
    });
    return badRequest("No organization found");
  }

  const { data, error } = await supabase
    .from("documents")
    .insert({
      ...parsed.data,
      org_id: membership.org_id,
      created_by: user.id,
      status: "draft",
    })
    .select()
    .single();

  if (error) {
    return serverError(error, "POST /api/v1/documents — db insert failed");
  }

  logger.info("POST /api/v1/documents — created", {
    docId: data.id,
    title: data.title,
  });
  return NextResponse.json({ data }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createDocumentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("documents")
    .select("*, projects(name)")
    .order("updated_at", { ascending: false });

  if (error) {
    logger.api("GET", "/api/v1/documents", 500, { error: error.message });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
    return NextResponse.json(
      { error: "Validation failed", details },
      { status: 400 }
    );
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
    return NextResponse.json(
      { error: "No organization found" },
      { status: 400 }
    );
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
    logger.error("POST /api/v1/documents — db insert failed", {
      error: error.message,
      code: error.code,
    });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  logger.info("POST /api/v1/documents — created", {
    docId: data.id,
    title: data.title,
  });
  return NextResponse.json({ data }, { status: 201 });
}

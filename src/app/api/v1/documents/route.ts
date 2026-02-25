import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/utils/logger";
import { debugLog } from "@/lib/utils/debug-logger";
import { unauthorized, badRequest, serverError } from "@/lib/utils/api-errors";
import { z } from "zod";

const DEFAULT_ORG_ID = "00000000-0000-0000-0000-000000000001";
const DEFAULT_PROJECT_ID = "00000000-0000-0000-0000-000000000002";

const createDocSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional(),
  doc_type: z.string().max(50).optional(),
  template_id: z.string().uuid().nullish(),
  project_id: z.string().uuid().nullish(),
  policy_domain: z.string().max(100).optional(),
  batch_id: z.string().uuid().optional(),
  batch_name: z.string().max(200).optional(),
  // Accept but ignore fields that don't exist in the DB
  classification: z.string().optional(),
  origin: z.string().optional(),
  global_prompt: z.string().optional(),
  status: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return unauthorized();

  const admin = createAdminClient();
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get('limit')) || 50, 200);
  const offset = Number(searchParams.get('offset')) || 0;

  // Get user's org
  const { data: membership } = await admin
    .from("organization_members" as any)
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const orgId = (membership as any)?.org_id || DEFAULT_ORG_ID;

  const { data, error, count } = await admin
    .from("documents")
    .select("*", { count: 'exact' })
    .eq("org_id", orgId)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return serverError(error, "GET /api/v1/documents");
  }

  // Fetch creator display names from users view
  let profileMap: Record<string, string> = {};
  try {
    const creatorIds = [...new Set((data || []).map((d: any) => d.created_by).filter(Boolean))];
    if (creatorIds.length > 0) {
      const { data: users } = await admin
        .from("users" as any)
        .select("id, display_name, email")
        .in("id", creatorIds);
      if (users) {
        profileMap = Object.fromEntries(
          (users as any[]).map((u) => [u.id, u.display_name || u.email || "Unknown"])
        );
      }
    }
  } catch {
    // users view may not exist — graceful fallback
  }

  // Enrich documents with computed defaults for fields that may not exist in DB yet
  const enriched = (data || []).map((d: any) => ({
    ...d,
    doc_type: d.doc_type || (d.policy_domain ? "policy" : "document"),
    status: d.status || "draft",
    origin: d.origin || "created",
    version: d.version ?? 1,
    created_by_name: profileMap[d.created_by] || "Unknown",
  }));

  return NextResponse.json({ data: enriched, total: count });
}

export async function POST(request: NextRequest) {
  const SRC = 'api/documents/POST';
  debugLog.info(SRC, 'POST — start');

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    debugLog.error(SRC, 'POST — unauthorized');
    return unauthorized();
  }
  debugLog.info(SRC, 'POST — authenticated', { userId: user.id });

  const body = await request.json();
  logger.info("POST /api/v1/documents — request body", { body });
  debugLog.info(SRC, 'POST — request body', {
    title: body.title,
    policy_domain: body.policy_domain,
    batch_id: body.batch_id,
    doc_type: body.doc_type,
  });

  const parsed = createDocSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.flatten();
    debugLog.error(SRC, 'POST — validation failed', {
      fieldErrors: details.fieldErrors as any,
      formErrors: details.formErrors,
      receivedKeys: Object.keys(body),
    });
    logger.warn("POST /api/v1/documents — validation failed", {
      fieldErrors: details.fieldErrors,
      formErrors: details.formErrors,
      receivedKeys: Object.keys(body),
    });
    return badRequest("Validation failed", details);
  }

  const admin = createAdminClient();

  // Get user's org
  const { data: membership } = await admin
    .from("organization_members" as any)
    .select("org_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();

  const orgId = (membership as any)?.org_id || DEFAULT_ORG_ID;
  debugLog.info(SRC, 'POST — resolved org', { orgId, hasMembership: !!membership });

  // Build insert data
  const insertData: Record<string, any> = {
    title: parsed.data.title,
    org_id: orgId,
    project_id: parsed.data.project_id || DEFAULT_PROJECT_ID,
    created_by: user.id,
    doc_type: parsed.data.doc_type || "policy",
    status: "draft",
    origin: "created",
    version: 1,
  };

  if (parsed.data.description) insertData.description = parsed.data.description;
  if (parsed.data.template_id) insertData.template_id = parsed.data.template_id;
  if (parsed.data.policy_domain) insertData.policy_domain = parsed.data.policy_domain;
  if (parsed.data.batch_id) insertData.batch_id = parsed.data.batch_id;
  if (parsed.data.batch_name) insertData.batch_name = parsed.data.batch_name;

  debugLog.info(SRC, 'POST — inserting document', { insertData });

  let { data, error } = await (admin
    .from("documents") as any)
    .insert(insertData)
    .select()
    .single();

  // If insert fails because new columns don't exist yet, retry without them
  if (error && error.message?.includes("schema cache")) {
    debugLog.warn(SRC, 'POST — retrying without new columns (schema cache error)', { error: error.message });
    logger.warn("POST /api/v1/documents — retrying without new columns", { error: error.message });
    const { doc_type: _dt, status: _s, origin: _o, version: _v, ...fallbackData } = insertData;
    ({ data, error } = await (admin
      .from("documents") as any)
      .insert(fallbackData)
      .select()
      .single());
  }

  if (error) {
    debugLog.error(SRC, 'POST — db insert FAILED', { error: error.message, code: error.code, details: error.details });
    return serverError(error, "POST /api/v1/documents — db insert failed");
  }

  debugLog.info(SRC, 'POST — document created successfully', {
    docId: (data as any).id,
    title: (data as any).title,
    policy_domain: (data as any).policy_domain,
  });
  logger.info("POST /api/v1/documents — created", {
    docId: (data as any).id,
    title: (data as any).title,
  });
  return NextResponse.json({ data }, { status: 201 });
}

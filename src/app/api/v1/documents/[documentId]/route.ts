import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateDocumentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { debugLog } from "@/lib/utils/debug-logger";
import { inngest } from "@/inngest/client";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";
import { mapPolicyToRequirements } from "@/lib/grc/compliance/policy-mapper";

const SRC = "api/documents/[id]/GET";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    debugLog.info(SRC, "GET — start", { documentId });

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      debugLog.error(SRC, "GET — unauthorized");
      return unauthorized();
    }
    debugLog.info(SRC, "GET — authenticated", { userId: user.id });

    // Use admin client to bypass RLS — user is already authenticated above
    const admin = createAdminClient();

    // Fetch document, sections, facts, and DSO in parallel
    // NOTE: No FK join on section_versions — the fk_active_version constraint
    // does not exist in the actual DB, so we fetch versions separately below.
    const [docResult, sectionsResult, factsResult, dsoResult] =
      await Promise.all([
        admin
          .from("documents")
          .select("*")
          .eq("id", documentId)
          .single(),
        admin
          .from("document_sections" as any)
          .select("*")
          .eq("document_id", documentId)
          .order("order_index", { ascending: true }),
        admin
          .from("document_facts")
          .select("*")
          .eq("document_id", documentId)
          .order("created_at", { ascending: true }),
        admin
          .from("document_state_objects")
          .select("*")
          .eq("document_id", documentId)
          .maybeSingle(),
      ]);

    // Fetch active version content separately (no FK relationship in DB)
    const rawSections = (sectionsResult.data || []) as any[];
    const activeVersionIds = rawSections
      .map((s: any) => s.active_version_id)
      .filter(Boolean) as string[];

    const versionMap = new Map<string, { id: string; content: string; edit_source: string }>();
    if (activeVersionIds.length > 0) {
      const { data: versions } = await admin
        .from("section_versions" as any)
        .select("id, content, edit_source")
        .in("id", activeVersionIds);
      for (const v of (versions || []) as any[]) {
        versionMap.set(v.id, v);
      }
    }

    // Attach version data in the shape the client expects (section_versions key)
    const sectionsWithVersions = rawSections.map((s: any) => ({
      ...s,
      section_versions: s.active_version_id && versionMap.has(s.active_version_id)
        ? versionMap.get(s.active_version_id)
        : null,
    }));

    debugLog.info(SRC, "GET — query results", {
      docFound: !!docResult.data,
      docError: docResult.error?.message || null,
      sectionCount: rawSections.length,
      versionsLoaded: versionMap.size,
      factCount: factsResult.data?.length ?? 0,
      dsoFound: !!dsoResult.data,
    });

    if (docResult.error || !docResult.data) {
      if (docResult.error) {
        debugLog.error(SRC, "GET — document fetch failed", {
          documentId,
          message: docResult.error.message,
          code: docResult.error.code,
        });
        logger.error("Document fetch failed", {
          documentId,
          message: docResult.error.message,
          code: docResult.error.code,
        });
      }
      return notFound("Document");
    }

    debugLog.info(SRC, "GET — returning", {
      documentId,
      title: docResult.data.title,
      sectionCount: sectionsResult.data?.length ?? 0,
    });

    return NextResponse.json({
      data: {
        document: docResult.data,
        sections: sectionsWithVersions,
        facts: factsResult.data ?? [],
        dso: dsoResult.data ?? null,
      },
    });
  } catch (err) {
    debugLog.error(SRC, "GET — exception", {
      error: err instanceof Error ? err.message : String(err),
    });
    return serverError(err, "GET document failed");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const body = await request.json();
    logger.info("PATCH document request", { documentId, body });
    const parsed = updateDocumentSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn("PATCH document validation failed", {
        documentId,
        received: body,
        details: parsed.error.flatten(),
      });
      return badRequest("Validation failed", parsed.error.flatten());
    }

    // Use admin client to bypass RLS for DB operations
    const admin = createAdminClient();

    // Verify document exists
    const { data: existing } = await admin
      .from("documents")
      .select("id")
      .eq("id", documentId)
      .single();

    if (!existing) return notFound("Document");

    const { data, error } = await (admin
      .from("documents") as any)
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", documentId)
      .select()
      .single();

    if (error) {
      // If column doesn't exist, give a clear error so the user knows the migration is needed
      if (error.message?.includes("column") || error.code === "42703") {
        logger.error("PATCH document — missing columns, migration 00015 not applied", {
          documentId,
          error: error.message,
        });
        return NextResponse.json(
          { error: "Database migration required. Run migration 00015_document_fields.sql in Supabase SQL Editor." },
          { status: 500 }
        );
      }
      return serverError(error, "PATCH document database error");
    }

    logger.info("Document updated", { documentId });

    // When a policy is activated, refresh its compliance mappings so gaps resolve immediately
    const newStatus = parsed.data.status
    if (newStatus === 'active' || newStatus === 'complete') {
      try {
        const mapResult = await mapPolicyToRequirements(documentId)
        logger.info("Policy activated — mappings refreshed", { documentId, ...mapResult })
      } catch (mapErr) {
        // Non-blocking — mappings will be refreshed on next gap analysis
        logger.warn("Post-activation mapping refresh failed", { documentId, error: mapErr })
      }
    }

    return NextResponse.json({ data });
  } catch (err) {
    return serverError(err, "PATCH document failed");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    // Verify document exists
    const { data: existing } = await supabase
      .from("documents")
      .select("id, org_id")
      .eq("id", documentId)
      .single();

    if (!existing) return notFound("Document");

    // Cancel any active Inngest jobs before deleting
    const { data: activeJobs } = await supabase
      .from("jobs")
      .select("id")
      .eq("document_id", documentId)
      .in("status", ["pending", "running"]);

    if (activeJobs && activeJobs.length > 0) {
      const activeJobIds = activeJobs.map((j) => j.id);
      const now = new Date().toISOString();

      // Mark jobs as cancelled
      await supabase
        .from("jobs")
        .update({ status: "cancelled", completed_at: now })
        .in("id", activeJobIds);

      // Mark their pending/running steps as failed
      await supabase
        .from("job_steps")
        .update({
          status: "failed",
          failure_reason: "Document deleted",
          updated_at: now,
        })
        .in("job_id", activeJobIds)
        .in("status", ["pending", "running"]);

      // Send cancel event to Inngest so running functions stop
      try {
        await inngest.send(
          activeJobs.map((j) => ({
            name: "document/job.cancelled" as const,
            data: {
              jobId: j.id,
              documentId,
              orgId: existing.org_id,
            },
          }))
        );
      } catch (inngestErr) {
        logger.warn("Failed to send Inngest cancel events", {
          documentId,
          error: inngestErr instanceof Error ? inngestErr.message : "Unknown",
        });
      }
    }

    // Delete related data in order (respecting foreign key constraints)
    // 1. Get section IDs first (section_versions doesn't have document_id)
    const { data: sections } = await supabase
      .from("document_sections")
      .select("id")
      .eq("document_id", documentId);

    // 2. Delete section versions via section_id
    if (sections && sections.length > 0) {
      const sectionIds = sections.map((s) => s.id);
      await supabase
        .from("section_versions")
        .delete()
        .in("section_id", sectionIds);
    }

    // 3. Delete document sections
    await supabase
      .from("document_sections")
      .delete()
      .eq("document_id", documentId);

    // 3. Delete document facts
    await supabase
      .from("document_facts")
      .delete()
      .eq("document_id", documentId);

    // 4. Delete document state object
    await supabase
      .from("document_state_objects")
      .delete()
      .eq("document_id", documentId);

    // 5. Delete document versions
    await supabase
      .from("document_versions")
      .delete()
      .eq("document_id", documentId);

    // 6. Delete document locks
    await supabase
      .from("document_locks")
      .delete()
      .eq("document_id", documentId);

    // 7. Delete source documents linked to this document
    await supabase
      .from("source_documents")
      .delete()
      .eq("document_id", documentId);

    // 8. Delete jobs and job steps
    const { data: jobs } = await supabase
      .from("jobs")
      .select("id")
      .eq("document_id", documentId);

    if (jobs && jobs.length > 0) {
      const jobIds = jobs.map((j) => j.id);
      await supabase.from("job_steps").delete().in("job_id", jobIds);
      await supabase.from("jobs").delete().eq("document_id", documentId);
    }

    // 9. Delete notifications linked to this document
    await supabase.from("notifications").delete().eq("document_id", documentId);

    // 10. Finally delete the document itself
    const { error } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId);

    if (error) return serverError(error, "DELETE document database error");

    logger.info("Document deleted", { documentId });
    return NextResponse.json({ data: { id: documentId, deleted: true } });
  } catch (err) {
    return serverError(err, "DELETE document failed");
  }
}

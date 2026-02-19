import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { updateDocumentSchema } from "@/lib/schemas";
import { logger } from "@/lib/utils/logger";
import { inngest } from "@/inngest/client";
import { unauthorized, notFound, badRequest, serverError } from "@/lib/utils/api-errors";

export async function GET(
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

    // Fetch document, sections, facts, and DSO in parallel
    const [docResult, sectionsResult, factsResult, dsoResult] =
      await Promise.all([
        supabase
          .from("documents")
          .select("*, projects(name)")
          .eq("id", documentId)
          .single(),
        supabase
          .from("document_sections")
          .select(
            "*, section_versions!fk_active_version(id, content, content_html, version_number)"
          )
          .eq("document_id", documentId)
          .order("order_index", { ascending: true }),
        supabase
          .from("document_facts")
          .select("*")
          .eq("document_id", documentId)
          .order("created_at", { ascending: true }),
        supabase
          .from("document_state_objects")
          .select("*")
          .eq("document_id", documentId)
          .single(),
      ]);

    if (docResult.error || !docResult.data) {
      if (docResult.error) {
        logger.error("Document fetch failed", {
          documentId,
          message: docResult.error.message,
          code: docResult.error.code,
        });
      }
      return notFound("Document");
    }

    return NextResponse.json({
      data: {
        document: docResult.data,
        sections: sectionsResult.data ?? [],
        facts: factsResult.data ?? [],
        dso: dsoResult.data ?? null,
      },
    });
  } catch (err) {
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

    // Verify document exists and user has access
    const { data: existing } = await supabase
      .from("documents")
      .select("id")
      .eq("id", documentId)
      .single();

    if (!existing) return notFound("Document");

    const { data, error } = await supabase
      .from("documents")
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq("id", documentId)
      .select()
      .single();

    if (error) return serverError(error, "PATCH document database error");

    logger.info("Document updated", { documentId });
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
    // 1. Delete section versions
    await supabase
      .from("section_versions")
      .delete()
      .eq("document_id", documentId);

    // 2. Delete document sections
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

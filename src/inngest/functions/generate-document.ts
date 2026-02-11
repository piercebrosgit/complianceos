import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logUsage } from "@/lib/utils/usage-logger";

export const generateDocument = inngest.createFunction(
  {
    id: "generate-document",
    name: "Generate Document",
    retries: 1,
    concurrency: [{ limit: 3 }],
  },
  { event: "document/generate.requested" },
  async ({ event, step }) => {
    const { documentId, jobId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Log Inngest job start
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:generate-document",
      operation: "job_start",
      job_id: jobId,
    });

    // Step 1: Acquire document lock
    await step.run("acquire-lock", async () => {
      // Remove any stale locks first
      await supabase
        .from("document_locks")
        .delete()
        .eq("document_id", documentId);

      const { error } = await supabase.from("document_locks").insert({
        document_id: documentId,
        job_id: jobId,
        owner: "generate-document",
        mode: "generation",
        heartbeat_at: new Date().toISOString(),
      });
      if (error) throw new Error(`Failed to acquire lock: ${error.message}`);
    });

    // Step 2: Compile job spec
    const jobSpec = await step.run("compile-job-spec", async () => {
      const [docResult, factsResult, sectionsResult, sourcesResult, dsoResult] =
        await Promise.all([
          supabase.from("documents").select("*").eq("id", documentId).single(),
          supabase
            .from("document_facts")
            .select("*")
            .eq("document_id", documentId),
          supabase
            .from("document_sections")
            .select("*")
            .eq("document_id", documentId)
            .order("order_index"),
          supabase
            .from("source_documents")
            .select("*")
            .eq("document_id", documentId)
            .eq("status", "ready"),
          supabase
            .from("document_state_objects")
            .select("*")
            .eq("document_id", documentId)
            .single(),
        ]);

      // Freeze the job spec
      await supabase
        .from("jobs")
        .update({
          status: "running",
          started_at: new Date().toISOString(),
          job_spec: {
            documentId,
            facts: factsResult.data ?? [],
            sources: (sourcesResult.data ?? []).map((s) => ({
              id: s.id,
              summary: s.summary,
            })),
            settings: { model: "gemini-2.5-flash", maxRetries: 3 },
            frozenAt: new Date().toISOString(),
          },
        })
        .eq("id", jobId);

      // Update document status
      await supabase
        .from("documents")
        .update({ status: "generating" })
        .eq("id", documentId);

      return {
        sections: sectionsResult.data ?? [],
        dso: dsoResult.data,
        chapterIntentCards:
          (dsoResult.data?.chapter_intent_cards as Record<string, unknown>[]) ??
          [],
      };
    });

    // Step 3: Group sections by chapter (depth 0 sections are chapters)
    const chapters = await step.run("group-chapters", async () => {
      const sections = jobSpec.sections;
      const chapterGroups: Record<
        string,
        { chapterId: string; title: string; sectionIds: string[] }
      > = {};

      let currentChapterId: string | null = null;
      for (const section of sections) {
        if (section.depth === 0) {
          currentChapterId = section.id;
          chapterGroups[section.id] = {
            chapterId: section.id,
            title: section.title,
            sectionIds: [section.id],
          };
        } else if (currentChapterId && chapterGroups[currentChapterId]) {
          chapterGroups[currentChapterId].sectionIds.push(section.id);
        }
      }

      // Update job progress
      const totalSections = sections.length;
      const chaptersProgress: Record<string, unknown> = {};
      for (const [chId, ch] of Object.entries(chapterGroups)) {
        chaptersProgress[chId] = {
          chapterId: chId,
          title: ch.title,
          totalSections: ch.sectionIds.length,
          completedSections: 0,
          status: "pending",
        };
      }
      await supabase
        .from("jobs")
        .update({
          progress: JSON.parse(
            JSON.stringify({
              totalSections,
              completedSections: 0,
              chapters: chaptersProgress,
            })
          ),
        })
        .eq("id", jobId);

      return chapterGroups;
    });

    // Step 4: Fan-out - invoke chapter lanes in parallel
    const chapterIds = Object.keys(chapters);
    const chapterResults = await Promise.all(
      chapterIds.map((chapterId) =>
        step.invoke(`chapter-lane-${chapterId}`, {
          function: inngest.createFunction(
            { id: "chapter-lane", name: "Chapter Lane" },
            { event: "document/chapter.process" },
            async () => ({ success: true })
          ),
          data: {
            documentId,
            jobId,
            chapterId,
            orgId,
            sectionIds: chapters[chapterId].sectionIds,
          },
        })
      )
    );

    // Step 5: Cross-document review
    await step.run("cross-document-review", async () => {
      // Check if job was cancelled
      const { data: jobData } = await supabase
        .from("jobs")
        .select("status")
        .eq("id", jobId)
        .single();
      if (jobData?.status === "cancelled") return;

      // TODO: Compile full document and call Gemini for cross-document review
      // When integrated, pass usage context:
      // const result = await generateContent(prompt, {
      //   usage: { org_id: orgId, user_id: userId, operation: 'cross_doc_review', job_id: jobId },
      // });
    });

    // Step 6: Release lock and complete
    await step.run("release-lock", async () => {
      await supabase
        .from("document_locks")
        .delete()
        .eq("document_id", documentId);

      await supabase
        .from("jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", jobId);

      await supabase
        .from("documents")
        .update({ status: "review" })
        .eq("id", documentId);
    });

    // Log Inngest job completion
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:generate-document",
      operation: "job_complete",
      job_id: jobId,
    });

    // Step 7: Send completion event
    await step.sendEvent("generation-completed", {
      name: "document/generation.completed",
      data: { documentId, jobId, orgId, success: true },
    });

    return { success: true, documentId, jobId };
  }
);

import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logUsage } from "@/lib/utils/usage-logger";
import { draftChapter } from "@/lib/generation/chapter-drafter";
import { updateDSOAfterChapter } from "@/lib/generation/state-machine";
import { assembleChapterContextPack } from "@/lib/ai/context-pack";

export const generateDocument = inngest.createFunction(
  {
    id: "generate-document",
    name: "Generate Document",
    retries: 1,
    concurrency: [{ limit: 3 }],
    cancelOn: [{ event: "document/job.cancelled", match: "data.documentId" }],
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

    // Step 2: Create generation job and load sections
    const genJob = await step.run("setup-generation-job", async () => {
      const { data: newJob, error: jobError } = await supabase
        .from("jobs")
        .insert({
          document_id: documentId,
          org_id: orgId,
          kind: "generate",
          status: "running",
          created_by: userId,
          started_at: new Date().toISOString(),
          progress: { totalSections: 0, completedSections: 0, chapters: {} },
        })
        .select()
        .single();
      if (jobError)
        throw new Error(
          `Failed to create generation job: ${jobError.message}`
        );

      await supabase
        .from("documents")
        .update({ status: "generating" })
        .eq("id", documentId);

      const { data: sections } = await supabase
        .from("document_sections")
        .select("*")
        .eq("document_id", documentId)
        .order("order_index");

      return { genJobId: newJob.id, sections: sections ?? [] };
    });

    // Step 3: Group sections by chapter (depth-0 sections are chapter heads)
    const chapterList = await step.run("group-chapters", async () => {
      const sections = genJob.sections;
      const chapters: Array<{
        chapterId: string;
        title: string;
        order: number;
        sectionIds: string[];
      }> = [];

      let currentChapter: (typeof chapters)[0] | null = null;
      let chapterIndex = 0;

      for (const section of sections) {
        if (section.depth === 0) {
          currentChapter = {
            chapterId: section.id,
            title: section.title,
            order: chapterIndex,
            sectionIds: [section.id],
          };
          chapters.push(currentChapter);
          chapterIndex++;
        } else if (currentChapter) {
          currentChapter.sectionIds.push(section.id);
        }
      }

      // Initialize job progress
      const totalSections = sections.length;
      const chaptersProgress: Record<string, unknown> = {};
      for (const ch of chapters) {
        chaptersProgress[ch.chapterId] = {
          chapterId: ch.chapterId,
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
        .eq("id", genJob.genJobId);

      return chapters;
    });

    // Step 4: Process each chapter sequentially
    let totalCompleted = 0;

    for (let chIdx = 0; chIdx < chapterList.length; chIdx++) {
      const chapter = chapterList[chIdx];

      // Check for cancellation before each chapter
      const shouldContinue = await step.run(
        `check-cancel-ch-${chIdx}`,
        async () => {
          const { data } = await supabase
            .from("jobs")
            .select("status")
            .eq("id", genJob.genJobId)
            .single();
          return data?.status !== "cancelled";
        }
      );
      if (!shouldContinue) break;

      // Draft the chapter
      await step.run(`draft-chapter-${chIdx}`, async () => {
        // Mark chapter as running
        await supabase
          .from("jobs")
          .update({
            progress: await getUpdatedProgress(
              supabase,
              genJob.genJobId,
              chapter.chapterId,
              { status: "running" }
            ),
          })
          .eq("id", genJob.genJobId);

        // Mark all sections in this chapter as running
        await supabase
          .from("document_sections")
          .update({ runtime_status: "running" })
          .in("id", chapter.sectionIds);

        // Assemble chapter context from the DB (fresh DSO each time)
        const context = await assembleChapterContextPack(
          supabase,
          documentId,
          chapter.order,
          chapter.sectionIds
        );

        // Call the chapter drafter (1 Gemini call)
        const { result, promptTokens, completionTokens } = await draftChapter({
          docType: context.docType,
          docTitle: context.docTitle,
          globalPrompt: context.globalPrompt,
          fullOutline: context.fullOutline,
          chapterIntentCard: context.intentCard,
          sectionsToWrite: context.sectionsToWrite,
          allocatedFacts: context.allocatedFacts,
          previousChapterSummaries: context.previousChapterSummaries,
          topicsCovered: context.topicsCovered,
          glossary: context.glossary,
          entities: context.entities,
          styleProfile: context.styleProfile,
          usage: {
            org_id: orgId,
            user_id: userId,
            operation: "draft_chapter",
            job_id: genJob.genJobId,
          },
        });

        // Persist section versions
        const sectionContents: Array<{ title: string; content: string }> = [];
        for (const sectionId of chapter.sectionIds) {
          const section = genJob.sections.find((s) => s.id === sectionId);
          if (!section) continue;

          const content = result.sections[section.title] ?? "";
          if (!content) continue;

          sectionContents.push({ title: section.title, content });

          // Create section version
          const { data: version } = await supabase
            .from("section_versions")
            .insert({
              section_id: sectionId,
              document_id: documentId,
              org_id: orgId,
              content,
              content_html: "",
              edit_source: "ai",
              version_number: 1,
              context_used: {
                chapterOrder: chapter.order,
                promptTokens,
                completionTokens,
              },
            })
            .select()
            .single();

          // Set as active version
          await supabase
            .from("document_sections")
            .update({
              pending_version_id: version?.id,
              active_version_id: version?.id,
              runtime_status: "validated",
            })
            .eq("id", sectionId);
        }

        // Create job step record for the chapter
        await supabase.from("job_steps").insert({
          job_id: genJob.genJobId,
          section_id: chapter.sectionIds[0],
          chapter_id: chapter.chapterId,
          status: "completed",
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          model_id: "gemini-2.5-flash-lite",
        });

        // Extract used fact keys from the generated content
        const allContent = sectionContents.map((s) => s.content).join("\n");
        const factKeyMatches = allContent.match(/\{\{FACT:(\w+)\}\}/g) ?? [];
        const usedFactKeys = [
          ...new Set(
            factKeyMatches.map((m) => m.replace("{{FACT:", "").replace("}}", ""))
          ),
        ];

        // Update DSO with chapter results
        await updateDSOAfterChapter(
          supabase,
          documentId,
          chapter.order,
          chapter.title,
          result.chapter_summary,
          sectionContents,
          usedFactKeys
        );

        // Update job progress
        totalCompleted += chapter.sectionIds.length;
        await supabase
          .from("jobs")
          .update({
            progress: await getUpdatedProgress(
              supabase,
              genJob.genJobId,
              chapter.chapterId,
              {
                status: "completed",
                completedSections: chapter.sectionIds.length,
              },
              totalCompleted
            ),
          })
          .eq("id", genJob.genJobId);
      });
    }

    // Step 5: Release lock and complete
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
        .eq("id", genJob.genJobId);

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
      job_id: genJob.genJobId,
    });

    return { success: true, documentId, jobId: genJob.genJobId };
  }
);

/**
 * Helper to get updated progress JSON for a job, merging chapter status changes.
 */
async function getUpdatedProgress(
  supabase: ReturnType<typeof createAdminClient>,
  jobId: string,
  chapterId: string,
  chapterUpdate: { status?: string; completedSections?: number },
  totalCompleted?: number
): Promise<string> {
  const { data: currentJob } = await supabase
    .from("jobs")
    .select("progress")
    .eq("id", jobId)
    .single();

  const progress = (currentJob?.progress as Record<string, unknown>) ?? {
    totalSections: 0,
    completedSections: 0,
    chapters: {},
  };

  const chapters = (progress.chapters as Record<string, Record<string, unknown>>) ?? {};
  if (chapters[chapterId]) {
    if (chapterUpdate.status) {
      chapters[chapterId].status = chapterUpdate.status;
    }
    if (chapterUpdate.completedSections !== undefined) {
      chapters[chapterId].completedSections = chapterUpdate.completedSections;
    }
  }

  if (totalCompleted !== undefined) {
    progress.completedSections = totalCompleted;
  }

  progress.chapters = chapters;
  return JSON.parse(JSON.stringify(progress));
}

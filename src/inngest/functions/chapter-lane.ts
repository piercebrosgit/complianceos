import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logUsage } from "@/lib/utils/usage-logger";
import { draftChapter } from "@/lib/generation/chapter-drafter";
import { updateDSOAfterChapter } from "@/lib/generation/state-machine";
import { assembleChapterContextPack } from "@/lib/ai/context-pack";
import { markdownToHtml } from "@/lib/utils/markdown-to-html";

/**
 * Standalone chapter lane for manual re-generation of a single chapter.
 * The main generation flow in generate-document.ts processes chapters
 * sequentially and does not dispatch to this function.
 * This exists for future use cases like re-generating a single chapter.
 */
export const chapterLane = inngest.createFunction(
  {
    id: "chapter-lane",
    name: "Chapter Lane",
    retries: 2,
    concurrency: [{ limit: 10 }],
    cancelOn: [{ event: "document/job.cancelled", match: "data.documentId" }],
  },
  { event: "document/chapter.process" },
  async ({ event, step }) => {
    const { documentId, jobId, chapterId, orgId, sectionIds } = event.data;
    const supabase = createAdminClient();

    // Resolve userId from the job record
    const userId = await step.run("resolve-user", async () => {
      const { data } = await supabase
        .from("jobs")
        .select("created_by")
        .eq("id", jobId)
        .single();
      return data?.created_by ?? "system";
    });

    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:chapter-lane",
      operation: "chapter_start",
      job_id: jobId,
    });

    // Determine chapter order from the sections
    const chapterOrder = await step.run("get-chapter-order", async () => {
      const { data: allSections } = await supabase
        .from("document_sections")
        .select("id, depth")
        .eq("document_id", documentId)
        .eq("depth", 0)
        .order("order_index");

      const idx = (allSections ?? []).findIndex((s) => s.id === chapterId);
      return idx >= 0 ? idx : 0;
    });

    // Draft the chapter using the chapter drafter
    await step.run("draft-chapter", async () => {
      // Mark sections as running
      await supabase
        .from("document_sections")
        .update({ runtime_status: "running" })
        .in("id", sectionIds);

      // Assemble chapter context
      const context = await assembleChapterContextPack(
        supabase,
        documentId,
        chapterOrder,
        sectionIds
      );

      // Get all sections for this chapter
      const { data: sections } = await supabase
        .from("document_sections")
        .select("id, title")
        .in("id", sectionIds);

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
          job_id: jobId,
        },
      });

      // Persist section versions
      const sectionContents: Array<{ title: string; content: string }> = [];
      for (const sectionId of sectionIds) {
        const section = (sections ?? []).find((s) => s.id === sectionId);
        if (!section) continue;

        const content = result.sections[section.title] ?? "";
        if (!content) continue;

        sectionContents.push({ title: section.title, content });

        const contentHtml = await markdownToHtml(content);

        const { data: version } = await supabase
          .from("section_versions")
          .insert({
            section_id: sectionId,
            document_id: documentId,
            org_id: orgId,
            content,
            content_html: contentHtml,
            edit_source: "ai",
            version_number: 1,
            context_used: {
              chapterOrder,
              promptTokens,
              completionTokens,
            },
          })
          .select()
          .single();

        await supabase
          .from("document_sections")
          .update({
            pending_version_id: version?.id,
            active_version_id: version?.id,
            runtime_status: "validated",
          })
          .eq("id", sectionId);
      }

      // Create job step record
      await supabase.from("job_steps").insert({
        job_id: jobId,
        section_id: sectionIds[0],
        chapter_id: chapterId,
        status: "completed",
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        model_id: "gemini-2.5-flash-lite",
      });

      // Extract used fact keys
      const allContent = sectionContents.map((s) => s.content).join("\n");
      const factKeyMatches = allContent.match(/\{\{FACT:(\w+)\}\}/g) ?? [];
      const usedFactKeys = [
        ...new Set(
          factKeyMatches.map((m) => m.replace("{{FACT:", "").replace("}}", ""))
        ),
      ];

      // Update DSO
      await updateDSOAfterChapter(
        supabase,
        documentId,
        chapterOrder,
        context.intentCard.title,
        result.chapter_summary,
        sectionContents,
        usedFactKeys
      );

      // Update job progress
      const { data: currentJob } = await supabase
        .from("jobs")
        .select("progress")
        .eq("id", jobId)
        .single();

      if (currentJob?.progress) {
        const progress = currentJob.progress as Record<string, unknown>;
        const completedSections =
          ((progress.completedSections as number) ?? 0) + sectionIds.length;
        const chapters = progress.chapters as Record<
          string,
          Record<string, unknown>
        >;
        if (chapters[chapterId]) {
          chapters[chapterId].completedSections = sectionIds.length;
          chapters[chapterId].status = "completed";
        }
        await supabase
          .from("jobs")
          .update({
            progress: JSON.parse(
              JSON.stringify({ ...progress, completedSections, chapters })
            ),
          })
          .eq("id", jobId);
      }
    });

    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:chapter-lane",
      operation: "chapter_complete",
      job_id: jobId,
    });

    return { success: true, chapterId, sectionsProcessed: sectionIds.length };
  }
);

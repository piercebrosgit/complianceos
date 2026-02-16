import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logUsage } from "@/lib/utils/usage-logger";

export const planDocument = inngest.createFunction(
  {
    id: "plan-document",
    name: "Plan Document",
    retries: 2,
    concurrency: [{ limit: 5 }],
    cancelOn: [{ event: "document/job.cancelled", match: "data.documentId" }],
  },
  { event: "document/plan.requested" },
  async ({ event, step }) => {
    const { documentId, jobId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Log Inngest job start
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:plan-document",
      operation: "job_start",
      job_id: jobId,
    });

    // Step 1: Acquire document lock and mark job running
    await step.run("acquire-lock", async () => {
      // Remove any stale locks
      await supabase
        .from("document_locks")
        .delete()
        .eq("document_id", documentId);

      const { error } = await supabase.from("document_locks").insert({
        document_id: documentId,
        job_id: jobId,
        owner: "plan-document",
        mode: "generation",
        heartbeat_at: new Date().toISOString(),
      });
      if (error) throw new Error(`Failed to acquire lock: ${error.message}`);

      // Mark the existing job as running
      await supabase
        .from("jobs")
        .update({
          status: "running",
          started_at: new Date().toISOString(),
        })
        .eq("id", jobId);

      return { acquired: true };
    });

    // Step 2: Verify sections exist (wizard already saved them)
    const planData = await step.run("verify-plan-data", async () => {
      const [sectionsResult, factsResult] = await Promise.all([
        supabase
          .from("document_sections")
          .select("id, title, depth, order_index")
          .eq("document_id", documentId)
          .order("order_index"),
        supabase
          .from("document_facts")
          .select("key, value, data_type, confidence")
          .eq("document_id", documentId),
      ]);

      const sections = sectionsResult.data ?? [];
      const facts = factsResult.data ?? [];

      // Build chapter intent cards from top-level sections
      const chapterIntentCards = sections
        .filter((s) => s.depth === 0)
        .map((s) => ({
          title: s.title,
          purpose: "",
          themes: [],
          keyPoints: [],
        }));

      return { sectionCount: sections.length, factCount: facts.length, chapterIntentCards };
    });

    // Step 3: Load fact assignments from DSO (saved by wizard) and set up DSO
    const factAssignments = await step.run("load-fact-assignments", async () => {
      const { data: existingDso } = await supabase
        .from("document_state_objects")
        .select("fact_assignments, chapter_intent_cards")
        .eq("document_id", documentId)
        .single();

      return {
        factAssignments: existingDso?.fact_assignments ?? {},
        existingIntentCards: existingDso?.chapter_intent_cards ?? null,
      };
    });

    await step.run("setup-dso", async () => {
      // Use existing chapter intent cards from wizard if available, else generate from sections
      const intentCards =
        factAssignments.existingIntentCards ?? planData.chapterIntentCards;

      await supabase.from("document_state_objects").upsert(
        {
          document_id: documentId,
          org_id: orgId,
          glossary: {},
          entities: {},
          cross_references: {},
          style_profile: {},
          chapter_intent_cards: intentCards,
          chapter_summaries: {},
          topics_covered: [],
          fact_usage: {},
          fact_assignments: factAssignments.factAssignments,
        },
        { onConflict: "document_id" }
      );
    });

    // Step 4: Complete plan job
    await step.run("complete-job", async () => {
      await supabase
        .from("jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          progress: {
            totalSections: planData.sectionCount,
            completedSections: 0,
            chapters: {},
          },
        })
        .eq("id", jobId);

      // Release lock
      await supabase
        .from("document_locks")
        .delete()
        .eq("document_id", documentId);
    });

    // Log Inngest job completion
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:plan-document",
      operation: "job_complete",
      job_id: jobId,
    });

    // Step 5: Trigger document generation
    await step.sendEvent("trigger-generation", {
      name: "document/generate.requested",
      data: { documentId, jobId, orgId, userId },
    });

    return { success: true, documentId, jobId };
  }
);

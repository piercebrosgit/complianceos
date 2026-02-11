import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logUsage } from "@/lib/utils/usage-logger";

export const planDocument = inngest.createFunction(
  {
    id: "plan-document",
    name: "Plan Document",
    retries: 2,
    concurrency: [{ limit: 5 }],
  },
  { event: "document/plan.requested" },
  async ({ event, step }) => {
    const { documentId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Log Inngest job start
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:plan-document",
      operation: "job_start",
    });

    // Step 1: Acquire document lock
    await step.run("acquire-lock", async () => {
      const { error } = await supabase.from("document_locks").insert({
        document_id: documentId,
        owner: "plan-document",
        mode: "generation",
        heartbeat_at: new Date().toISOString(),
      });
      if (error) throw new Error(`Failed to acquire lock: ${error.message}`);
      return { acquired: true };
    });

    // Step 2: Create job record
    const job = await step.run("create-job", async () => {
      const { data, error } = await supabase
        .from("jobs")
        .insert({
          document_id: documentId,
          org_id: orgId,
          kind: "plan",
          status: "running",
          created_by: userId,
          started_at: new Date().toISOString(),
          progress: { totalSections: 0, completedSections: 0, chapters: {} },
        })
        .select()
        .single();
      if (error) throw new Error(`Failed to create job: ${error.message}`);
      return data;
    });

    // Step 3: Compile job spec (freeze current state)
    const jobSpec = await step.run("compile-job-spec", async () => {
      const [docResult, factsResult, sourcesResult, settingsResult] =
        await Promise.all([
          supabase.from("documents").select("*").eq("id", documentId).single(),
          supabase
            .from("document_facts")
            .select("*")
            .eq("document_id", documentId),
          supabase
            .from("source_documents")
            .select("*")
            .eq("document_id", documentId)
            .eq("status", "ready"),
          supabase
            .from("user_settings")
            .select("*")
            .eq("user_id", userId)
            .eq("org_id", orgId)
            .single(),
        ]);

      return {
        documentId,
        document: docResult.data,
        facts: factsResult.data ?? [],
        sources: sourcesResult.data ?? [],
        settings: {
          model: "gemini-2.5-flash",
          maxRetries: 3,
        },
        frozenAt: new Date().toISOString(),
      };
    });

    // Step 4: Call Gemini for planning
    const plan = await step.run("generate-plan", async () => {
      // TODO: Integrate Gemini SDK call with usage context:
      // const result = await generateJSON<PlanResult>(prompt, {
      //   usage: { org_id: orgId, user_id: userId, operation: 'plan_document', job_id: job.id },
      // });
      // For now, return a placeholder plan structure
      return {
        facts: [] as Array<{
          key: string;
          value: string;
          data_type: string;
          confidence: number;
        }>,
        sections: [] as Array<{
          title: string;
          depth: number;
          order_index: number;
          parent_index: number | null;
          contract: { purpose: string; required_terms?: string[] };
        }>,
        chapterIntentCards: [] as Array<{
          title: string;
          purpose: string;
          themes: string[];
          keyPoints: string[];
        }>,
      };
    });

    // Step 5: Persist plan to database
    await step.run("persist-plan", async () => {
      // Insert facts
      if (plan.facts.length > 0) {
        const factsToInsert = plan.facts.map((f) => ({
          document_id: documentId,
          org_id: orgId,
          key: f.key,
          value: f.value,
          data_type: f.data_type,
          confidence: f.confidence,
          source: "ai_planning",
        }));
        await supabase.from("document_facts").upsert(factsToInsert, {
          onConflict: "document_id,key",
        });
      }

      // Insert sections
      if (plan.sections.length > 0) {
        const sectionIds: string[] = [];
        for (const section of plan.sections) {
          const { data } = await supabase
            .from("document_sections")
            .insert({
              document_id: documentId,
              org_id: orgId,
              title: section.title,
              depth: section.depth,
              order_index: section.order_index,
              parent_section_id:
                section.parent_index !== null
                  ? sectionIds[section.parent_index]
                  : null,
              contract: section.contract,
              runtime_status: "planned",
            })
            .select("id")
            .single();
          sectionIds.push(data?.id ?? "");
        }
      }

      // Create/update DSO
      await supabase.from("document_state_objects").upsert(
        {
          document_id: documentId,
          org_id: orgId,
          glossary: {},
          entities: {},
          cross_references: {},
          style_profile: {},
          chapter_intent_cards: plan.chapterIntentCards,
        },
        { onConflict: "document_id" }
      );
    });

    // Step 6: Update job status
    await step.run("complete-job", async () => {
      await supabase
        .from("jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", job.id);

      // Release lock
      await supabase
        .from("document_locks")
        .delete()
        .eq("document_id", documentId);

      // Update document status
      await supabase
        .from("documents")
        .update({ status: "draft" })
        .eq("id", documentId);
    });

    // Log Inngest job completion
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:plan-document",
      operation: "job_complete",
      job_id: job.id,
    });

    // Step 7: Send completion event
    await step.sendEvent("plan-completed", {
      name: "document/plan.completed",
      data: { documentId, jobId: job.id, orgId },
    });

    return { success: true, documentId, jobId: job.id };
  }
);

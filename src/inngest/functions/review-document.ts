import { inngest } from "../client";
import { createAdminClient } from "@/lib/supabase/admin";
import { logUsage } from "@/lib/utils/usage-logger";
import { generateJSON } from "@/lib/ai/gemini";

export const reviewDocument = inngest.createFunction(
  {
    id: "review-document",
    name: "Review Document",
    retries: 2,
    cancelOn: [{ event: "document/job.cancelled", match: "data.documentId" }],
  },
  { event: "document/review.requested" },
  async ({ event, step }) => {
    const { documentId, jobId, orgId } = event.data;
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

    // Log Inngest job start
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:review-document",
      operation: "job_start",
      job_id: jobId,
    });

    // Step 1: Compile full document
    const fullDocument = await step.run("compile-document", async () => {
      const { data: sections } = await supabase
        .from("document_sections")
        .select("id, title, depth, order_index, active_version_id")
        .eq("document_id", documentId)
        .order("order_index");

      if (!sections || sections.length === 0) {
        throw new Error("No sections found");
      }

      const versionIds = sections
        .map((s) => s.active_version_id)
        .filter(Boolean) as string[];

      const { data: versions } = await supabase
        .from("section_versions")
        .select("id, content")
        .in("id", versionIds);

      const compiledSections = sections.map((s) => ({
        id: s.id,
        title: s.title,
        depth: s.depth,
        content:
          versions?.find((v) => v.id === s.active_version_id)?.content ?? "",
      }));

      return compiledSections;
    });

    // Step 2: Fetch DSO and facts for context
    const context = await step.run("fetch-context", async () => {
      const [dsoResult, factsResult] = await Promise.all([
        supabase
          .from("document_state_objects")
          .select("*")
          .eq("document_id", documentId)
          .single(),
        supabase
          .from("document_facts")
          .select("*")
          .eq("document_id", documentId),
      ]);

      return {
        dso: dsoResult.data,
        facts: factsResult.data ?? [],
      };
    });

    // Step 3: Call Gemini for cross-document review
    interface ReviewResult {
      fixes: Array<{
        sectionId: string;
        instruction: string;
        reason: string;
        priority: "high" | "medium" | "low";
      }>;
      summary: string;
    }

    const reviewResult = await step.run("cross-document-review", async () => {
      const documentText = fullDocument
        .map((s) => `## ${s.title}\n${s.content}`)
        .join("\n\n");

      const factsText = context.facts
        .map((f) => `- ${f.key}: ${f.value}`)
        .join("\n");

      const glossary = context.dso?.glossary ?? {};
      const glossaryText = Object.entries(glossary)
        .map(([term, def]) => `- ${term}: ${def}`)
        .join("\n");

      const entities = context.dso?.entities ?? {};
      const entitiesText = Object.entries(entities)
        .map(([name, info]) => `- ${name} (${(info as { type: string }).type})`)
        .join("\n");

      const sectionIds = fullDocument.map((s) => `"${s.id}" (${s.title})`).join(", ");

      const prompt = `You are a document reviewer. Analyze the following document for internal consistency, factual accuracy against the provided facts, correct usage of glossary terms, and overall quality.

## Document Sections
${documentText}

## Known Facts
${factsText || "None provided."}

## Glossary
${glossaryText || "None provided."}

## Entities
${entitiesText || "None provided."}

## Available Section IDs
${sectionIds}

Review the document and return a JSON object with:
- "fixes": an array of objects, each with:
  - "sectionId": the ID of the section to fix (must be one of the available section IDs)
  - "instruction": a specific instruction describing what to change
  - "reason": why this fix is needed
  - "priority": "high", "medium", or "low"
- "summary": a brief overall summary of the review findings

Focus on:
1. Contradictions between sections
2. Facts that are stated incorrectly compared to the known facts
3. Glossary terms used inconsistently
4. Missing or incomplete content
5. Logical flow issues between sections`;

      const { data } = await generateJSON<ReviewResult>(prompt, {
        maxOutputTokens: 8192,
        temperature: 0.3,
        usage: {
          org_id: orgId,
          user_id: userId,
          operation: "cross_doc_review",
          job_id: jobId,
        },
      });

      return data;
    });

    // Step 4: Store review results and complete job
    await step.run("store-results", async () => {
      await supabase
        .from("jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          progress: {
            reviewFixPlan: reviewResult,
            totalFixes: reviewResult.fixes.length,
          },
        })
        .eq("id", jobId);

      // Send notification
      const { data: doc } = await supabase
        .from("documents")
        .select("title, created_by")
        .eq("id", documentId)
        .single();

      if (doc) {
        await supabase.from("notifications").insert({
          org_id: orgId,
          user_id: doc.created_by,
          type: "review_complete",
          title: "Review Complete",
          message: `Cross-document review for "${doc.title}" is complete. ${reviewResult.fixes.length} issues found.`,
          document_id: documentId,
        });
      }
    });

    // Log Inngest job completion
    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: "inngest:review-document",
      operation: "job_complete",
      job_id: jobId,
    });

    return { success: true, documentId, fixCount: reviewResult.fixes.length };
  }
);

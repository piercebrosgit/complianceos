import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { logUsage } from '@/lib/utils/usage-logger';
import { generateJSON } from '@/lib/ai/gemini';
import {
  POLICY_DRAFTER_SYSTEM_PROMPT,
  buildPolicyDrafterPrompt,
} from '@/lib/ai/prompts/policy-drafter';
import { getFilteredSections } from '@/lib/constants/policy-templates';
import type { PolicyTemplateSection } from '@/lib/constants/policy-templates';

interface ChapterGroup {
  chapterId: string;
  title: string;
  order: number;
  sectionIds: string[];
  sections: Array<{
    id: string;
    title: string;
    depth: number;
    template: PolicyTemplateSection;
  }>;
}

interface ChapterDraftResult {
  sections: Record<string, string>;
  chapter_summary: string;
}

export const generatePolicyContent = inngest.createFunction(
  {
    id: 'generate-policy-content',
    name: 'Generate Policy Content',
    retries: 1,
    concurrency: [{ limit: 3 }],
    cancelOn: [{ event: 'document/job.cancelled', match: 'data.documentId' }],
  },
  { event: 'policy/content.generate' },
  async ({ event, step }) => {
    const { documentId, policyId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: 'inngest:generate-policy-content',
      operation: 'job_start',
    });

    // Step 1: Acquire document lock
    await step.run('acquire-lock', async () => {
      await supabase
        .from('document_locks')
        .delete()
        .eq('document_id', documentId);

      const { error } = await supabase.from('document_locks').insert({
        document_id: documentId,
        owner: 'generate-policy-content',
        mode: 'generation',
        heartbeat_at: new Date().toISOString(),
      });
      if (error) throw new Error(`Failed to acquire lock: ${error.message}`);
    });

    // Step 2: Create job and load sections
    const genJob = await step.run('setup-job', async () => {
      const { data: newJob, error: jobError } = await supabase
        .from('jobs')
        .insert({
          document_id: documentId,
          org_id: orgId,
          kind: 'generate',
          status: 'running',
          created_by: userId,
          started_at: new Date().toISOString(),
          progress: { totalSections: 0, completedSections: 0, chapters: {} },
        })
        .select()
        .single();
      if (jobError)
        throw new Error(`Failed to create job: ${jobError.message}`);

      await supabase
        .from('documents')
        .update({ status: 'generating' })
        .eq('id', documentId);

      const { data: sections } = await supabase
        .from('document_sections')
        .select('*')
        .eq('document_id', documentId)
        .order('order_index');

      return { genJobId: newJob.id, sections: sections ?? [] };
    });

    // Step 3: Load policy context
    const policyContext = await step.run('load-policy-context', async () => {
      const { data: policy } = await supabase
        .from('policies')
        .select('*')
        .eq('id', policyId)
        .single();

      if (!policy) throw new Error(`Policy ${policyId} not found`);

      const companyProfile = (policy.policy_profile as Record<string, unknown>) ?? {};
      const frameworks = (policy.compliance_frameworks as string[]) ?? [];
      const domain = policy.domain;

      // Fetch relevant regulations by matching frameworks
      const regulationRequirements: Array<{
        framework: string;
        requirements: Array<{ title: string; description: string }>;
      }> = [];

      if (frameworks.length > 0) {
        const { data: regulations } = await supabase
          .from('regulations')
          .select('name, short_code, requirements, affected_domains')
          .or(frameworks.map((f) => `affected_domains.cs.{${f}}`).join(','));

        if (regulations) {
          for (const reg of regulations) {
            const reqs = (reg.requirements as Array<{ title: string; description: string }>) ?? [];
            if (reqs.length > 0) {
              regulationRequirements.push({
                framework: reg.name || reg.short_code,
                requirements: reqs,
              });
            }
          }
        }
      }

      // Fetch relevant standards by matching frameworks
      const standardControls: Array<{
        framework: string;
        controls: Array<{ id: string; title: string; description: string }>;
      }> = [];

      if (frameworks.length > 0) {
        const { data: standards } = await supabase
          .from('standards')
          .select('name, framework, controls, domains')
          .or(frameworks.map((f) => `domains.cs.{${f}}`).join(','));

        if (standards) {
          for (const std of standards) {
            const ctrls = (std.controls as Array<{ id: string; title: string; description: string }>) ?? [];
            if (ctrls.length > 0) {
              standardControls.push({
                framework: std.name || std.framework,
                controls: ctrls,
              });
            }
          }
        }
      }

      // Get the filtered template sections
      const templateSections = getFilteredSections(domain, frameworks);

      return {
        policyTitle: policy.title,
        domain,
        companyProfile,
        complianceFrameworks: frameworks,
        regulationRequirements,
        standardControls,
        templateSections,
      };
    });

    // Step 4: Group sections by depth-0 chapter heads
    const chapterList = await step.run('group-chapters', async () => {
      const dbSections = genJob.sections;
      const templateSections = policyContext.templateSections;
      const chapters: ChapterGroup[] = [];

      let currentChapter: ChapterGroup | null = null;
      let chapterIndex = 0;

      for (let i = 0; i < dbSections.length; i++) {
        const section = dbSections[i];
        // Find matching template section by title
        const template = templateSections.find((t) => t.title === section.title);
        if (!template) continue;

        if (section.depth === 0) {
          currentChapter = {
            chapterId: section.id,
            title: section.title,
            order: chapterIndex,
            sectionIds: [section.id],
            sections: [{ id: section.id, title: section.title, depth: section.depth, template }],
          };
          chapters.push(currentChapter);
          chapterIndex++;
        } else if (currentChapter) {
          currentChapter.sectionIds.push(section.id);
          currentChapter.sections.push({
            id: section.id,
            title: section.title,
            depth: section.depth,
            template,
          });
        }
      }

      // Initialize job progress
      const totalSections = dbSections.length;
      const chaptersProgress: Record<string, unknown> = {};
      for (const ch of chapters) {
        chaptersProgress[ch.chapterId] = {
          chapterId: ch.chapterId,
          title: ch.title,
          totalSections: ch.sectionIds.length,
          completedSections: 0,
          status: 'pending',
        };
      }
      await supabase
        .from('jobs')
        .update({
          progress: JSON.parse(
            JSON.stringify({
              totalSections,
              completedSections: 0,
              chapters: chaptersProgress,
            })
          ),
        })
        .eq('id', genJob.genJobId);

      return chapters;
    });

    // Step 5: Draft each chapter sequentially
    let totalCompleted = 0;
    const previousChapterSummaries: Array<{ title: string; summary: string }> = [];

    for (let chIdx = 0; chIdx < chapterList.length; chIdx++) {
      const chapter = chapterList[chIdx];

      // Check for cancellation
      const shouldContinue = await step.run(
        `check-cancel-ch-${chIdx}`,
        async () => {
          const { data } = await supabase
            .from('jobs')
            .select('status')
            .eq('id', genJob.genJobId)
            .single();
          return data?.status !== 'cancelled';
        }
      );
      if (!shouldContinue) break;

      // Draft the chapter
      const chapterResult = await step.run(`draft-chapter-${chIdx}`, async () => {
        // Mark chapter as running
        await updateChapterProgress(supabase, genJob.genJobId, chapter.chapterId, { status: 'running' });

        // Mark sections as running
        await supabase
          .from('document_sections')
          .update({ runtime_status: 'running' })
          .in('id', chapter.sectionIds);

        // Build the policy drafter prompt
        const prompt = buildPolicyDrafterPrompt({
          policyTitle: policyContext.policyTitle,
          domain: policyContext.domain,
          companyProfile: policyContext.companyProfile,
          complianceFrameworks: policyContext.complianceFrameworks,
          regulationRequirements: policyContext.regulationRequirements,
          standardControls: policyContext.standardControls,
          sectionsToWrite: chapter.sections.map((s) => ({
            title: s.title,
            depth: s.depth,
            template: s.template,
          })),
          previousChapterSummaries,
          glossary: {},
        });

        // Call Gemini
        const { data: result, promptTokens, completionTokens } =
          await generateJSON<ChapterDraftResult>(prompt, {
            systemInstruction: POLICY_DRAFTER_SYSTEM_PROMPT,
            maxOutputTokens: 32768,
            temperature: 0.7,
            usage: {
              org_id: orgId,
              user_id: userId,
              operation: 'draft_policy_chapter',
              job_id: genJob.genJobId,
            },
          });

        // Persist section versions
        for (const sec of chapter.sections) {
          const content = result.sections[sec.title] ?? '';
          if (!content) continue;

          const { data: version } = await supabase
            .from('section_versions')
            .insert({
              section_id: sec.id,
              document_id: documentId,
              org_id: orgId,
              content,
              content_html: '',
              edit_source: 'ai',
              version_number: 1,
              context_used: {
                chapterOrder: chapter.order,
                promptTokens,
                completionTokens,
              },
            })
            .select()
            .single();

          await supabase
            .from('document_sections')
            .update({
              pending_version_id: version?.id,
              active_version_id: version?.id,
              runtime_status: 'validated',
            })
            .eq('id', sec.id);
        }

        // Create job step record
        await supabase.from('job_steps').insert({
          job_id: genJob.genJobId,
          section_id: chapter.sectionIds[0],
          chapter_id: chapter.chapterId,
          status: 'completed',
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          model_id: 'gemini-2.5-flash-lite',
        });

        return {
          summary: result.chapter_summary || `Chapter "${chapter.title}" content generated.`,
          promptTokens,
          completionTokens,
        };
      });

      // Track summaries for subsequent chapters
      previousChapterSummaries.push({
        title: chapter.title,
        summary: chapterResult.summary,
      });

      // Update job progress
      totalCompleted += chapter.sectionIds.length;
      await step.run(`update-progress-ch-${chIdx}`, async () => {
        await updateChapterProgress(
          supabase,
          genJob.genJobId,
          chapter.chapterId,
          { status: 'completed', completedSections: chapter.sectionIds.length },
          totalCompleted
        );
      });
    }

    // Step 6: Release lock and complete
    await step.run('release-lock', async () => {
      await supabase
        .from('document_locks')
        .delete()
        .eq('document_id', documentId);

      await supabase
        .from('jobs')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', genJob.genJobId);

      await supabase
        .from('documents')
        .update({ status: 'review' })
        .eq('id', documentId);
    });

    await logUsage({
      org_id: orgId,
      user_id: userId,
      model_id: 'inngest:generate-policy-content',
      operation: 'job_complete',
      job_id: genJob.genJobId,
    });

    return { success: true, documentId, policyId, jobId: genJob.genJobId };
  }
);

/**
 * Helper to update chapter progress in the job's progress JSON.
 */
async function updateChapterProgress(
  supabase: ReturnType<typeof createAdminClient>,
  jobId: string,
  chapterId: string,
  chapterUpdate: { status?: string; completedSections?: number },
  totalCompleted?: number
): Promise<void> {
  const { data: currentJob } = await supabase
    .from('jobs')
    .select('progress')
    .eq('id', jobId)
    .single();

  const progress = (currentJob?.progress as Record<string, unknown>) ?? {
    totalSections: 0,
    completedSections: 0,
    chapters: {},
  };

  const chapters =
    (progress.chapters as Record<string, Record<string, unknown>>) ?? {};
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

  await supabase
    .from('jobs')
    .update({ progress: JSON.parse(JSON.stringify(progress)) })
    .eq('id', jobId);
}

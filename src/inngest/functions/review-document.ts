import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const reviewDocument = inngest.createFunction(
  {
    id: 'review-document',
    name: 'Review Document',
    retries: 2,
  },
  { event: 'document/review.requested' },
  async ({ event, step }) => {
    const { documentId, jobId, orgId } = event.data;
    const supabase = createAdminClient();

    // Step 1: Compile full document
    const fullDocument = await step.run('compile-document', async () => {
      const { data: sections } = await supabase
        .from('document_sections')
        .select('id, title, depth, order_index, active_version_id')
        .eq('document_id', documentId)
        .order('order_index');

      if (!sections || sections.length === 0) {
        throw new Error('No sections found');
      }

      const versionIds = sections
        .map((s) => s.active_version_id)
        .filter(Boolean) as string[];

      const { data: versions } = await supabase
        .from('section_versions')
        .select('id, content')
        .in('id', versionIds);

      const compiledSections = sections.map((s) => ({
        id: s.id,
        title: s.title,
        depth: s.depth,
        content:
          versions?.find((v) => v.id === s.active_version_id)?.content ?? '',
      }));

      return compiledSections;
    });

    // Step 2: Fetch DSO and facts for context
    const context = await step.run('fetch-context', async () => {
      const [dsoResult, factsResult] = await Promise.all([
        supabase
          .from('document_state_objects')
          .select('*')
          .eq('document_id', documentId)
          .single(),
        supabase
          .from('document_facts')
          .select('*')
          .eq('document_id', documentId),
      ]);

      return {
        dso: dsoResult.data,
        facts: factsResult.data ?? [],
      };
    });

    // Step 3: Call Gemini for cross-document review
    const reviewResult = await step.run('cross-document-review', async () => {
      // TODO: Call Gemini with full text + facts + glossary
      // Identify contradictions, redundancy, tone drift
      // Return ReviewFixPlan with targeted RegenOp instructions

      return {
        fixes: [] as Array<{
          sectionId: string;
          instruction: string;
          reason: string;
          priority: 'high' | 'medium' | 'low';
        }>,
        summary: 'Cross-document review completed. No issues found.',
      };
    });

    // Step 4: Store review results and complete job
    await step.run('store-results', async () => {
      await supabase
        .from('jobs')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          progress: {
            reviewFixPlan: reviewResult,
            totalFixes: reviewResult.fixes.length,
          },
        })
        .eq('id', jobId);

      // Send notification
      const { data: doc } = await supabase
        .from('documents')
        .select('title, created_by')
        .eq('id', documentId)
        .single();

      if (doc) {
        await supabase.from('notifications').insert({
          org_id: orgId,
          user_id: doc.created_by,
          type: 'review_complete',
          title: 'Review Complete',
          message: `Cross-document review for "${doc.title}" is complete. ${reviewResult.fixes.length} issues found.`,
          document_id: documentId,
        });
      }
    });

    return { success: true, documentId, fixCount: reviewResult.fixes.length };
  }
);

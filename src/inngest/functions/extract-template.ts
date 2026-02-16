import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const extractTemplate = inngest.createFunction(
  {
    id: 'extract-template',
    name: 'Extract Template',
    retries: 2,
    cancelOn: [{ event: 'document/job.cancelled', match: 'data.documentId' }],
  },
  { event: 'document/template.extract' },
  async ({ event, step }) => {
    const { documentId, templateId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch document structure
    const structure = await step.run('fetch-structure', async () => {
      const { data: sections } = await supabase
        .from('document_sections')
        .select('id, title, depth, order_index, parent_section_id, contract, skeleton')
        .eq('document_id', documentId)
        .order('order_index');

      const { data: doc } = await supabase
        .from('documents')
        .select('doc_type, title')
        .eq('id', documentId)
        .single();

      return { sections: sections ?? [], doc };
    });

    // Step 2: Extract template sections
    await step.run('create-template-sections', async () => {
      const templateSections = structure.sections.map((s) => ({
        template_id: templateId,
        parent_section_id: null as string | null, // Will be resolved
        title: s.title,
        depth: s.depth,
        order_index: s.order_index,
        contract: s.contract,
        skeleton: s.skeleton,
        is_optional: false,
      }));

      // Insert template sections
      for (const section of templateSections) {
        await supabase.from('template_sections').insert(section);
      }

      // Update template status
      await supabase
        .from('templates')
        .update({
          extraction_mode: 'extracted',
          doc_type: structure.doc?.doc_type ?? 'custom',
        })
        .eq('id', templateId);
    });

    return { success: true, templateId, sectionCount: structure.sections.length };
  }
);

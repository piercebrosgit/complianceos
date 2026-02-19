import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';
import { getSectionVersionContent } from '@/lib/utils/dso-accessors';

const VALID_DOC_TYPES = [
  'business_report', 'prd', 'book', 'legal', 'research', 'custom',
];
const VALID_CATEGORIES = [
  'policy', 'contract', 'audit_report', 'questionnaire', 'vendor_assessment', 'general',
];
const VALID_SENSITIVITIES = ['public', 'internal', 'confidential', 'restricted'];

interface ClassificationResult {
  doc_type: string;
  categories: string[];
  sub_category: string | null;
  sensitivity: string;
}

export const classifyDocument = inngest.createFunction(
  {
    id: 'classify-document',
    name: 'Classify Document',
    retries: 2,
  },
  { event: 'document/classify.requested' },
  async ({ event, step }) => {
    const { documentId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch document content
    const content = await step.run('fetch-content', async () => {
      const { data: doc } = await supabase
        .from('documents')
        .select('id, title, doc_type')
        .eq('id', documentId)
        .single();

      if (!doc) throw new Error('Document not found');

      const { data: sections } = await supabase
        .from('document_sections')
        .select('title, section_versions!fk_active_version(content)')
        .eq('document_id', documentId)
        .order('order_index', { ascending: true });

      const parts: string[] = [];
      for (const section of sections ?? []) {
        parts.push(`## ${section.title}\n${getSectionVersionContent(section.section_versions)}`);
      }

      return {
        title: doc.title,
        doc_type: doc.doc_type,
        text: parts.join('\n\n').slice(0, 8000),
      };
    });

    // Step 2: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 3: Classify via Gemini
    const classification = await step.run('classify', async () => {
      const prompt = `Classify this document. Analyze the content and return a JSON object with:
- "doc_type": one of ${JSON.stringify(VALID_DOC_TYPES)}
- "categories": array of one or more from ${JSON.stringify(VALID_CATEGORIES)}
- "sub_category": a specific sub-category string or null
- "sensitivity": one of ${JSON.stringify(VALID_SENSITIVITIES)}

Document title: "${content.title}"
Current doc_type: "${content.doc_type}"

Content:
${content.text}`;

      const { data } = await generateJSON<ClassificationResult>(prompt, {
        apiKey: apiKey ?? undefined,
        temperature: 0.2,
        maxOutputTokens: 512,
      });

      // Sanitize
      return {
        doc_type: VALID_DOC_TYPES.includes(data.doc_type) ? data.doc_type : content.doc_type,
        categories: (data.categories ?? []).filter((c: string) => VALID_CATEGORIES.includes(c)),
        sub_category: data.sub_category ?? null,
        sensitivity: VALID_SENSITIVITIES.includes(data.sensitivity) ? data.sensitivity : 'internal',
      };
    });

    // Step 4: Apply classification to document
    await step.run('apply-classification', async () => {
      const categories = classification.categories.length > 0
        ? classification.categories
        : ['general'];

      await supabase
        .from('documents')
        .update({
          categories,
          sub_category: classification.sub_category,
          sensitivity: classification.sensitivity as 'public' | 'internal' | 'confidential' | 'restricted',
          updated_at: new Date().toISOString(),
        })
        .eq('id', documentId);
    });

    return { success: true, documentId, classification };
  }
);

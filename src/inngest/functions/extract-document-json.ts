import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';
import { getSectionVersionContent } from '@/lib/utils/dso-accessors';

interface ExtractedStructure {
  obligations: string[];
  requirements: string[];
  controls_addressed: string[];
  key_terms: Record<string, string>;
  deadlines: Array<{ description: string; date: string }>;
}

export const extractDocumentJson = inngest.createFunction(
  {
    id: 'extract-document-json',
    name: 'Extract Document JSON',
    retries: 2,
  },
  { event: 'compliance/extract-json.requested' },
  async ({ event, step }) => {
    const { documentId, orgId, userId, extractType = 'full' } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch document content
    const content = await step.run('fetch-content', async () => {
      const { data: doc } = await supabase
        .from('documents')
        .select('id, title')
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
        text: parts.join('\n\n').slice(0, 15000),
      };
    });

    // Step 2: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 3: Extract JSON via Gemini
    const extracted = await step.run('extract-json', async () => {
      const prompt = `Analyze this document and extract structured data as JSON. Return an object with:
- "obligations": array of obligation strings found in the document
- "requirements": array of requirement strings
- "controls_addressed": array of compliance control IDs or descriptions the document addresses
- "key_terms": object mapping term names to their definitions
- "deadlines": array of objects with "description" and "date" fields

Extract type: "${extractType}" — focus on ${extractType === 'full' ? 'all aspects' : extractType}.

Document title: "${content.title}"

Content:
${content.text}`;

      const { data } = await generateJSON<ExtractedStructure>(prompt, {
        apiKey: apiKey ?? undefined,
        temperature: 0.2,
        maxOutputTokens: 4096,
      });

      return {
        obligations: Array.isArray(data.obligations) ? data.obligations : [],
        requirements: Array.isArray(data.requirements) ? data.requirements : [],
        controls_addressed: Array.isArray(data.controls_addressed) ? data.controls_addressed : [],
        key_terms: data.key_terms && typeof data.key_terms === 'object' ? data.key_terms : {},
        deadlines: Array.isArray(data.deadlines) ? data.deadlines : [],
      };
    });

    // Step 4: Save extract
    await step.run('save-extract', async () => {
      // Upsert: delete old extract of same type, insert new
      await supabase
        .from('document_json_extracts')
        .delete()
        .eq('document_id', documentId)
        .eq('org_id', orgId)
        .eq('extract_type', extractType as 'full' | 'clauses' | 'requirements' | 'terms' | 'obligations');

      await supabase
        .from('document_json_extracts')
        .insert({
          document_id: documentId,
          org_id: orgId,
          extract_type: extractType as 'full' | 'clauses' | 'requirements' | 'terms' | 'obligations',
          structured_data: extracted,
          model_used: 'gemini-2.5-flash-lite',
          extracted_at: new Date().toISOString(),
        });

      // Create notification
      await supabase.from('notifications').insert({
        org_id: orgId,
        user_id: userId,
        type: 'document_json_extracted',
        title: 'Document Structure Extracted',
        message: `AI extraction completed for "${content.title}". Found ${extracted.obligations.length} obligations, ${extracted.requirements.length} requirements.`,
        document_id: documentId,
      });
    });

    return { success: true, documentId, extractType, extracted };
  }
);

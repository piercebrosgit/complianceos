import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';
import { getSectionVersionContent } from '@/lib/utils/dso-accessors';

interface AiAnswerResult {
  answers: Array<{
    item_id: string;
    suggested_answer: string;
    confidence: number;
    source_references: Array<{
      document_id: string;
      section_id?: string;
      title: string;
      excerpt: string;
    }>;
  }>;
}

export const answerQuestionnaire = inngest.createFunction(
  {
    id: 'answer-questionnaire',
    name: 'AI Answer Questionnaire',
    retries: 2,
  },
  { event: 'questionnaire/ai-answer.requested' },
  async ({ event, step }) => {
    const { questionnaireId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch questionnaire + unanswered items
    const questionnaire = await step.run('fetch-questionnaire', async () => {
      const { data: q } = await supabase
        .from('questionnaires')
        .select('*')
        .eq('id', questionnaireId)
        .single();
      if (!q) throw new Error('Questionnaire not found');

      const { data: items } = await supabase
        .from('questionnaire_items')
        .select('*')
        .eq('questionnaire_id', questionnaireId)
        .eq('status', 'unanswered')
        .order('order_index', { ascending: true });

      return { ...q, items: items ?? [] };
    });

    if (questionnaire.items.length === 0) {
      return { success: true, questionnaireId, message: 'No unanswered items' };
    }

    // Step 2: Fetch org content corpus
    const corpus = await step.run('fetch-org-content', async () => {
      const parts: string[] = [];

      // Fetch policies
      const { data: policies } = await supabase
        .from('policies')
        .select('id, title, domain, description')
        .eq('org_id', orgId)
        .limit(50);

      for (const p of policies ?? []) {
        parts.push(`[POLICY: ${p.title}] Domain: ${p.domain}\n${p.description ?? ''}`);
      }

      // Fetch documents with sections (batch query instead of N+1)
      const { data: docs } = await supabase
        .from('documents')
        .select('id, title')
        .eq('org_id', orgId)
        .limit(30);

      const docList = docs ?? [];
      const docIds = docList.map((d) => d.id);

      // Single batch query for all document sections
      const { data: allSections } = docIds.length > 0
        ? await supabase
            .from('document_sections')
            .select('document_id, title, section_versions!fk_active_version(content)')
            .in('document_id', docIds)
            .order('order_index', { ascending: true })
        : { data: [] as Array<{ document_id: string; title: string; section_versions: { content: string } | null }> };

      // Group sections by document_id
      const sectionsByDoc = new Map<string, typeof allSections>();
      for (const section of allSections ?? []) {
        const docId = section.document_id;
        if (!sectionsByDoc.has(docId)) sectionsByDoc.set(docId, []);
        sectionsByDoc.get(docId)!.push(section);
      }

      for (const doc of docList) {
        const docSections = (sectionsByDoc.get(doc.id) ?? []).slice(0, 20);
        const sectionTexts = docSections.map((s) => {
          return `### ${s.title}\n${getSectionVersionContent(s.section_versions)}`;
        }).join('\n');

        if (sectionTexts) {
          parts.push(`[DOCUMENT: ${doc.title}]\n${sectionTexts}`);
        }
      }

      // Fetch contracts
      const { data: contracts } = await supabase
        .from('contracts')
        .select('id, title, contract_type, key_terms')
        .eq('org_id', orgId)
        .limit(20);

      for (const c of contracts ?? []) {
        parts.push(`[CONTRACT: ${c.title}] Type: ${c.contract_type}`);
      }

      return parts.join('\n\n---\n\n').slice(0, 50000);
    });

    // Step 3: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 4: Process items in batches of 8
    const batchSize = 8;
    const batches: typeof questionnaire.items[] = [];
    for (let i = 0; i < questionnaire.items.length; i += batchSize) {
      batches.push(questionnaire.items.slice(i, i + batchSize));
    }

    let totalAnswered = 0;

    for (let batchIdx = 0; batchIdx < batches.length; batchIdx++) {
      const batch = batches[batchIdx];

      const answers = await step.run(`answer-batch-${batchIdx}`, async () => {
        const questionsText = batch.map((item, i) =>
          `Q${i + 1} (id: ${item.id}): ${item.question}`
        ).join('\n');

        const prompt = `You are an AI assistant helping answer a security questionnaire. Use the organization's policies, documents, and contracts as context to answer each question accurately.

For each question, provide:
- A clear, professional answer based on the organization's actual documentation
- A confidence score (0.0 to 1.0) based on how well the answer is supported
- Source references citing specific documents/sections used

Organization Context:
${corpus}

Questions to answer:
${questionsText}

Return a JSON object with an "answers" array. Each element must have:
- "item_id": the question id
- "suggested_answer": the answer text
- "confidence": number 0-1
- "source_references": array of { "document_id": string, "title": string, "excerpt": string (brief quote) }

If you cannot find relevant information for a question, set confidence to 0.1 and note that in the answer.`;

        const { data } = await generateJSON<AiAnswerResult>(prompt, {
          apiKey: apiKey ?? undefined,
          temperature: 0.3,
          maxOutputTokens: 8192,
        });

        return data.answers ?? [];
      });

      await step.run(`save-batch-${batchIdx}`, async () => {
        for (const answer of answers) {
          await supabase
            .from('questionnaire_items')
            .update({
              ai_suggested_answer: answer.suggested_answer,
              confidence: Math.min(1, Math.max(0, answer.confidence)),
              source_references: answer.source_references ?? [],
              status: 'ai_draft' as const,
              updated_at: new Date().toISOString(),
            })
            .eq('id', answer.item_id);
        }

        totalAnswered += answers.length;

        await supabase
          .from('questionnaires')
          .update({
            ai_answered_items: totalAnswered,
            answered_items: totalAnswered,
            updated_at: new Date().toISOString(),
          })
          .eq('id', questionnaireId);
      });
    }

    // Step 5: Update status + create notification
    await step.run('update-status', async () => {
      await supabase
        .from('questionnaires')
        .update({
          status: 'human_review' as const,
          updated_at: new Date().toISOString(),
        })
        .eq('id', questionnaireId);

      // Create notification for the user who triggered it
      await supabase.from('notifications').insert({
        org_id: orgId,
        user_id: userId,
        type: 'questionnaire_ai_completed',
        title: 'AI Answering Complete',
        message: `AI has completed answering ${totalAnswered} questions in "${questionnaire.title}". Please review the suggested answers.`,
      });
    });

    return { success: true, questionnaireId, totalAnswered };
  }
);

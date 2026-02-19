import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';
import type { Json } from '@/lib/supabase/database.types';
import { getSectionVersionContent } from '@/lib/utils/dso-accessors';

interface ExtractedClause {
  clause_type: string;
  original_text: string;
  risk_level: string;
  ai_analysis: {
    summary: string;
    risk_factors: string[];
    recommendations: string[];
  };
}

interface ExtractionResult {
  clauses: ExtractedClause[];
}

const VALID_CLAUSE_TYPES = [
  'liability', 'indemnification', 'termination', 'confidentiality', 'ip_ownership',
  'warranty', 'force_majeure', 'governing_law', 'dispute_resolution', 'payment_terms',
  'data_protection', 'non_compete', 'non_solicitation', 'assignment', 'amendment',
  'notice', 'insurance', 'compliance', 'other',
];

const VALID_RISK_LEVELS = ['critical', 'high', 'medium', 'low', 'none'];

export const extractClauses = inngest.createFunction(
  {
    id: 'extract-contract-clauses',
    name: 'Extract Contract Clauses',
    retries: 2,
  },
  { event: 'contract/clauses.extract' },
  async ({ event, step }) => {
    const { contractId, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch contract content
    const content = await step.run('fetch-content', async () => {
      const { data: contract } = await supabase
        .from('contracts')
        .select('id, title, document_id, contract_type')
        .eq('id', contractId)
        .single();

      if (!contract) throw new Error('Contract not found');

      let text = '';
      if (contract.document_id) {
        const { data: sections } = await supabase
          .from('document_sections')
          .select('title, section_versions!fk_active_version(content)')
          .eq('document_id', contract.document_id)
          .order('order_index', { ascending: true });

        const parts: string[] = [];
        for (const section of sections ?? []) {
          parts.push(`## ${section.title}\n${getSectionVersionContent(section.section_versions)}`);
        }
        text = parts.join('\n\n');
      }

      return {
        title: contract.title,
        contractType: contract.contract_type,
        text: text.slice(0, 12000),
      };
    });

    // Step 2: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 3: Extract clauses via Gemini
    const extraction = await step.run('extract-via-gemini', async () => {
      const prompt = `Extract and analyze all legal clauses from this ${content.contractType} contract. Return a JSON object with a "clauses" array. Each clause should have:
- "clause_type": one of ${JSON.stringify(VALID_CLAUSE_TYPES)}
- "original_text": the exact text of the clause from the contract
- "risk_level": one of ${JSON.stringify(VALID_RISK_LEVELS)} — assess risk from the perspective of a reviewing party
- "ai_analysis": { "summary": brief description, "risk_factors": array of concerns, "recommendations": array of suggestions }

Contract title: "${content.title}"
Contract type: ${content.contractType}

Content:
${content.text}`;

      const { data } = await generateJSON<ExtractionResult>(prompt, {
        apiKey: apiKey ?? undefined,
        temperature: 0.2,
        maxOutputTokens: 8192,
      });

      return (data.clauses ?? []).map((c: ExtractedClause) => ({
        clause_type: VALID_CLAUSE_TYPES.includes(c.clause_type) ? c.clause_type : 'other',
        original_text: c.original_text || '',
        risk_level: VALID_RISK_LEVELS.includes(c.risk_level) ? c.risk_level : 'none',
        ai_analysis: c.ai_analysis || {},
      }));
    });

    // Step 4: Save clauses to database
    await step.run('save-clauses', async () => {
      if (extraction.length === 0) return;

      for (const c of extraction) {
        await supabase.from('contract_clauses').insert({
          contract_id: contractId as string,
          clause_type: c.clause_type,
          original_text: c.original_text,
          status: 'original' as const,
          risk_level: c.risk_level as 'critical' | 'high' | 'medium' | 'low' | 'none',
          ai_analysis: c.ai_analysis as Json,
        });
      }

      // Create notification
      await supabase.from('notifications').insert({
        org_id: orgId,
        user_id: userId,
        type: 'contract_clauses_extracted',
        title: 'Clause Extraction Complete',
        message: `Extracted ${extraction.length} clauses from contract.`,
        contract_id: contractId,
      });
    });

    return { success: true, contractId, clauseCount: extraction.length };
  }
);

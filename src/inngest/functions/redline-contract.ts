import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';

interface RedlineProposal {
  clause_id: string;
  proposed_text: string;
  risk_level: string;
  rationale: string;
}

interface RedlineResult {
  proposals: RedlineProposal[];
}

const VALID_RISK_LEVELS = ['critical', 'high', 'medium', 'low', 'none'];

export const redlineContract = inngest.createFunction(
  {
    id: 'redline-contract',
    name: 'Redline Contract',
    retries: 2,
  },
  { event: 'contract/redline.requested' },
  async ({ event, step }) => {
    const { contractId, orgId, userId, policyIds, concerns } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch contract and clauses
    const contractData = await step.run('fetch-contract-clauses', async () => {
      const { data: contract } = await supabase
        .from('contracts')
        .select('id, title, contract_type')
        .eq('id', contractId)
        .single();

      if (!contract) throw new Error('Contract not found');

      const { data: clauses } = await supabase
        .from('contract_clauses')
        .select('id, clause_type, original_text, risk_level, ai_analysis')
        .eq('contract_id', contractId)
        .order('clause_type');

      return {
        title: contract.title,
        contractType: contract.contract_type,
        clauses: clauses ?? [],
      };
    });

    // Step 2: Fetch relevant policies (if specified)
    const policyContext = await step.run('fetch-policies', async () => {
      if (!policyIds || policyIds.length === 0) return '';

      const { data: policies } = await supabase
        .from('policies')
        .select('title, description, domain')
        .in('id', policyIds);

      if (!policies || policies.length === 0) return '';

      return policies
        .map((p) => `Policy: "${p.title}" (${p.domain})\n${p.description || ''}`)
        .join('\n\n');
    });

    // Step 3: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 4: Generate redline suggestions
    const redlines = await step.run('generate-redlines', async () => {
      if (contractData.clauses.length === 0) return [];

      const clauseList = contractData.clauses
        .map((c) => `ID: ${c.id}\nType: ${c.clause_type}\nRisk: ${c.risk_level}\nText: ${c.original_text.slice(0, 500)}`)
        .join('\n\n---\n\n');

      const prompt = `You are a legal contract reviewer. Review these clauses and suggest redline improvements. Return a JSON object with a "proposals" array. Each proposal should have:
- "clause_id": the ID of the clause being redlined
- "proposed_text": the improved clause text
- "risk_level": one of ${JSON.stringify(VALID_RISK_LEVELS)} — the new risk level after applying the proposed text
- "rationale": brief explanation of why the change is suggested

Focus on clauses that are high risk, missing important protections, or could expose the reviewing party to liability.

Contract: "${contractData.title}" (${contractData.contractType})

${policyContext ? `Relevant organizational policies:\n${policyContext}\n\n` : ''}
${concerns ? `User concerns: ${concerns}\n\n` : ''}
Clauses to review:
${clauseList}`;

      const { data } = await generateJSON<RedlineResult>(prompt, {
        apiKey: apiKey ?? undefined,
        temperature: 0.2,
        maxOutputTokens: 8192,
      });

      return (data.proposals ?? []).filter(
        (p: RedlineProposal) => p.clause_id && p.proposed_text
      );
    });

    // Step 5: Save proposals
    await step.run('save-proposals', async () => {
      const clauseIds = new Set(contractData.clauses.map((c) => c.id));

      for (const proposal of redlines) {
        if (!clauseIds.has(proposal.clause_id)) continue;

        await supabase
          .from('contract_clauses')
          .update({
            proposed_text: proposal.proposed_text,
            status: 'proposed',
            proposed_by: userId,
            risk_level: VALID_RISK_LEVELS.includes(proposal.risk_level)
              ? proposal.risk_level as 'critical' | 'high' | 'medium' | 'low' | 'none'
              : undefined,
            notes: proposal.rationale || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', proposal.clause_id);
      }

      // Notification
      if (redlines.length > 0) {
        await supabase.from('notifications').insert({
          org_id: orgId,
          user_id: userId,
          type: 'contract_clause_proposed',
          title: 'AI Redline Suggestions Generated',
          message: `${redlines.length} redline suggestions generated for contract.`,
          contract_id: contractId,
        });
      }
    });

    return { success: true, contractId, proposalCount: redlines.length };
  }
);

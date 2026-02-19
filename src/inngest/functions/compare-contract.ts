import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';
import { getSectionVersionContent } from '@/lib/utils/dso-accessors';

interface ComparisonResult {
  findings: { area: string; finding: string; severity: string }[];
  risk_score: number;
  non_compliant_clauses: { clause_type: string; issue: string; recommendation: string }[];
  recommendations: { priority: string; action: string; rationale: string }[];
}

export const compareContract = inngest.createFunction(
  {
    id: 'compare-contract',
    name: 'Compare Contract',
    retries: 2,
  },
  { event: 'contract/compare.requested' },
  async ({ event, step }) => {
    const { contractId, orgId, userId, comparedAgainstType, comparedAgainstId, context } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch contract content
    const contractContent = await step.run('fetch-contract', async () => {
      const { data: contract } = await supabase
        .from('contracts')
        .select('id, title, contract_type, document_id, key_terms')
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

      // Also include existing extracted clauses
      const { data: clauses } = await supabase
        .from('contract_clauses')
        .select('clause_type, original_text, risk_level')
        .eq('contract_id', contractId);

      return {
        title: contract.title,
        contractType: contract.contract_type,
        keyTerms: contract.key_terms,
        text: text.slice(0, 12000),
        clauses: clauses ?? [],
      };
    });

    // Step 2: Fetch comparison target
    const targetContent = await step.run('fetch-target', async () => {
      if (comparedAgainstType === 'policy' && comparedAgainstId) {
        const { data: policy } = await supabase
          .from('policies')
          .select('title, description, domain, compliance_frameworks')
          .eq('id', comparedAgainstId)
          .single();
        return { type: 'policy', data: policy };
      }
      // For other types, use context string
      return { type: comparedAgainstType, data: { context: context || 'General compliance standards' } };
    });

    // Step 3: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 4: Compare via Gemini
    const comparison = await step.run('compare-via-gemini', async () => {
      const prompt = `Compare this contract against the provided ${comparedAgainstType} and identify compliance issues, risks, and gaps. Return a JSON object with:
- "findings": array of { "area": string, "finding": string, "severity": "critical"|"high"|"medium"|"low" }
- "risk_score": number from 0-100 (100 = highest risk)
- "non_compliant_clauses": array of { "clause_type": string, "issue": string, "recommendation": string }
- "recommendations": array of { "priority": "critical"|"high"|"medium"|"low", "action": string, "rationale": string }

Contract: "${contractContent.title}" (${contractContent.contractType})
Contract text:
${contractContent.text}

${contractContent.clauses.length > 0 ? `Extracted clauses:\n${contractContent.clauses.map((c) => `- [${c.clause_type}] ${c.original_text.slice(0, 200)}`).join('\n')}` : ''}

Comparing against (${comparedAgainstType}):
${JSON.stringify(targetContent.data)}`;

      const { data } = await generateJSON<ComparisonResult>(prompt, {
        apiKey: apiKey ?? undefined,
        temperature: 0.2,
        maxOutputTokens: 8192,
      });

      return {
        findings: data.findings ?? [],
        risk_score: typeof data.risk_score === 'number' ? Math.min(100, Math.max(0, data.risk_score)) : null,
        non_compliant_clauses: data.non_compliant_clauses ?? [],
        recommendations: data.recommendations ?? [],
      };
    });

    // Step 5: Save comparison
    await step.run('save-comparison', async () => {
      await supabase.from('contract_comparisons').insert({
        contract_id: contractId,
        org_id: orgId,
        compared_against_type: comparedAgainstType as 'regulation' | 'standard' | 'policy' | 'template',
        compared_against_id: comparedAgainstId || null,
        findings: comparison.findings,
        risk_score: comparison.risk_score,
        non_compliant_clauses: comparison.non_compliant_clauses,
        recommendations: comparison.recommendations,
        created_by: userId,
      });

      // Notify if high risk
      if (comparison.risk_score !== null && comparison.risk_score >= 60) {
        await supabase.from('notifications').insert({
          org_id: orgId,
          user_id: userId,
          type: 'contract_non_compliance',
          title: 'Contract Non-Compliance Issues Found',
          message: `Risk score: ${comparison.risk_score}/100. ${comparison.non_compliant_clauses.length} non-compliant clauses found.`,
          contract_id: contractId,
        });
      }
    });

    return { success: true, contractId, riskScore: comparison.risk_score };
  }
);

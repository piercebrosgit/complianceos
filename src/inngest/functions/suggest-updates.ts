import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';

interface PolicySuggestion {
  policy_id: string;
  impact_summary: string;
  affected_sections: string[];
  urgency: 'immediate' | 'soon' | 'next_review';
}

export const suggestUpdates = inngest.createFunction(
  {
    id: 'suggest-policy-updates',
    name: 'Suggest Policy Updates from Regulation Changes',
    retries: 2,
  },
  { event: 'knowledgebase/suggest-updates' },
  async ({ event, step }) => {
    const { regulationUpdateId, orgIds } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch the regulation update with parent regulation/standard
    const update = await step.run('fetch-update', async () => {
      const { data } = await supabase
        .from('regulation_updates')
        .select('*, regulations(name, short_code, affected_domains), standards(name, short_code, domains)')
        .eq('id', regulationUpdateId)
        .single();
      return data;
    });

    if (!update) return { success: false, error: 'Update not found' };

    let notificationsCreated = 0;

    // Step 2: For each org, find affected policies and suggest updates
    for (const orgId of orgIds) {
      const suggestions = await step.run(`suggest-${orgId}`, async () => {
        // Get parent info
        const parent = update.regulations ?? update.standards;
        const parentName = (parent as Record<string, unknown>)?.name ?? 'Unknown';
        const parentCode = (parent as Record<string, unknown>)?.short_code ?? '';
        const parentDomains = ((parent as Record<string, unknown>)?.affected_domains ??
          (parent as Record<string, unknown>)?.domains ?? []) as string[];

        // Find potentially affected policies
        const { data: policies } = await supabase
          .from('policies')
          .select('id, title, domain, compliance_frameworks, status')
          .eq('org_id', orgId)
          .in('status', ['published', 'approved', 'needs_update']);

        if (!policies || policies.length === 0) return [];

        // Filter to policies that might be affected
        const relevant = policies.filter((p) => {
          const frameworkMatch = (p.compliance_frameworks ?? []).some(
            (f: string) => f === parentCode || parentDomains.includes(f)
          );
          const domainMatch = parentDomains.includes(p.domain);
          return frameworkMatch || domainMatch;
        });

        if (relevant.length === 0) return [];

        const policyList = relevant
          .map((p) => `- [${p.id}] "${p.title}" (domain: ${p.domain}, frameworks: ${(p.compliance_frameworks ?? []).join(', ')})`)
          .join('\n');

        const prompt = `A regulatory/standard update has been detected:
Title: ${update.title}
Summary: ${update.summary}
Type: ${update.update_type}
Severity: ${update.severity}
Parent: ${parentName} (${parentCode})

Here are the organization's potentially affected policies:
${policyList}

For each policy that IS genuinely affected by this update, return a suggestion:
{
  "policy_id": "the uuid",
  "impact_summary": "1-2 sentence description of how this policy is affected",
  "affected_sections": ["list of sections that may need updating"],
  "urgency": "immediate" | "soon" | "next_review"
}

Return a JSON array (empty if no policies are genuinely affected).`;

        const { data } = await generateJSON<PolicySuggestion[]>(prompt, {
          temperature: 0.2,
          maxOutputTokens: 4096,
        });

        return Array.isArray(data) ? data : [];
      });

      // Step 3: Create notifications and mark policies as needs_update
      await step.run(`notify-${orgId}`, async () => {
        for (const suggestion of suggestions) {
          // Mark policy as needs_update if urgency is immediate
          if (suggestion.urgency === 'immediate') {
            await supabase
              .from('policies')
              .update({ status: 'needs_update' })
              .eq('id', suggestion.policy_id)
              .eq('org_id', orgId);
          }

          // Get policy owner for notification
          const { data: policy } = await supabase
            .from('policies')
            .select('owner_id, title')
            .eq('id', suggestion.policy_id)
            .single();

          if (!policy) continue;

          // Create notification
          const notificationType = update.regulation_id
            ? 'regulation_updated'
            : 'standard_updated';

          await supabase.from('notifications').insert({
            org_id: orgId,
            user_id: policy.owner_id,
            type: notificationType,
            title: `Policy "${policy.title}" may need updating`,
            message: `${update.title}: ${suggestion.impact_summary}`,
            policy_id: suggestion.policy_id,
            regulation_update_id: regulationUpdateId,
          });
          notificationsCreated++;
        }
      });
    }

    return { success: true, regulationUpdateId, notificationsCreated };
  }
);

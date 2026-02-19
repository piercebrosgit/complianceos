import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateJSON } from '@/lib/ai/gemini';
import { getUserApiKey } from '../helpers/get-user-api-key';

interface ControlEntry {
  id: string;
  family: string;
  title: string;
  description: string;
}

interface MappingSuggestion {
  control_id: string;
  policy_id: string;
  coverage_status: 'full' | 'partial' | 'compensating';
  confidence: number;
}

export const autoMapCompliance = inngest.createFunction(
  {
    id: 'auto-map-compliance',
    name: 'Auto-Map Compliance Controls',
    retries: 2,
  },
  { event: 'compliance/auto-map.requested' },
  async ({ event, step }) => {
    const { standardId, framework, orgId, userId } = event.data;
    const supabase = createAdminClient();

    // Step 1: Fetch standard controls
    const controls = await step.run('fetch-standard-controls', async () => {
      const { data: standard } = await supabase
        .from('standards')
        .select('controls')
        .eq('id', standardId)
        .single();

      if (!standard) throw new Error('Standard not found');

      const parsed = (standard.controls ?? []) as unknown as ControlEntry[];
      return parsed;
    });

    if (controls.length === 0) {
      return { success: true, message: 'No controls found in standard', mappingsCreated: 0 };
    }

    // Step 2: Fetch org policies
    const policies = await step.run('fetch-org-policies', async () => {
      const { data } = await supabase
        .from('policies')
        .select('id, title, domain, compliance_frameworks, description')
        .eq('org_id', orgId)
        .neq('status', 'retired');

      return (data ?? []).map((p) => ({
        id: p.id,
        title: p.title,
        domain: p.domain,
        frameworks: p.compliance_frameworks as string[],
        description: p.description,
      }));
    });

    if (policies.length === 0) {
      return { success: true, message: 'No active policies found', mappingsCreated: 0 };
    }

    // Step 3: Get user's API key
    const apiKey = await step.run('get-api-key', async () => {
      return getUserApiKey(userId);
    });

    // Step 4: Process controls in batches
    let totalMappings = 0;
    const batchSize = 12;

    for (let i = 0; i < controls.length; i += batchSize) {
      const batch = controls.slice(i, i + batchSize);
      const batchIndex = Math.floor(i / batchSize);

      const mappings = await step.run(`map-batch-${batchIndex}`, async () => {
        const controlList = batch.map((c) => `- ${c.id}: ${c.title} — ${c.description}`).join('\n');
        const policyList = policies.map((p) => `- ${p.id}: "${p.title}" (domain: ${p.domain}, frameworks: ${p.frameworks.join(', ')})`).join('\n');

        const prompt = `You are a compliance analyst. Match these controls from the ${framework} standard to the most relevant policies.

Controls:
${controlList}

Policies:
${policyList}

For each control, find the best matching policy (if any). Return a JSON array of objects with:
- "control_id": the control ID
- "policy_id": the matched policy ID
- "coverage_status": "full" if the policy fully addresses the control, "partial" if partially, "compensating" if it provides alternative coverage
- "confidence": number 0-1 indicating match confidence

Only include matches with confidence >= 0.5. If no policy matches a control, omit it.`;

        const { data } = await generateJSON<MappingSuggestion[]>(prompt, {
          apiKey: apiKey ?? undefined,
          temperature: 0.2,
          maxOutputTokens: 2048,
        });

        return (Array.isArray(data) ? data : []).filter(
          (s) => s.confidence >= 0.6 && s.control_id && s.policy_id
        );
      });

      // Step 5: Upsert mappings for this batch
      if (mappings.length > 0) {
        await step.run(`save-batch-${batchIndex}`, async () => {
          for (const m of mappings) {
            const controlMeta = batch.find((c) => c.id === m.control_id);
            await supabase
              .from('compliance_mappings')
              .upsert({
                org_id: orgId,
                policy_id: m.policy_id,
                standard_id: standardId,
                control_id: m.control_id,
                control_title: controlMeta?.title ?? null,
                coverage_status: m.coverage_status,
                last_assessed_at: new Date().toISOString(),
                assessed_by: userId,
              }, {
                onConflict: 'org_id,COALESCE(policy_id,\'00000000-0000-0000-0000-000000000000\'::uuid),COALESCE(document_id,\'00000000-0000-0000-0000-000000000000\'::uuid),control_id',
              });
          }
          totalMappings += mappings.length;
        });
      }
    }

    // Step 6: Create notification
    await step.run('notify', async () => {
      await supabase.from('notifications').insert({
        org_id: orgId,
        user_id: userId,
        type: 'compliance_auto_mapped',
        title: 'Auto-Mapping Complete',
        message: `AI mapped ${totalMappings} control${totalMappings !== 1 ? 's' : ''} to policies for ${framework}.`,
      });
    });

    return { success: true, framework, mappingsCreated: totalMappings };
  }
);

import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const autoCreateRisk = inngest.createFunction(
  {
    id: 'auto-create-risk',
    name: 'Auto Create Risk Entry',
    retries: 2,
  },
  { event: 'risk/auto-create' },
  async ({ event, step }) => {
    const supabase = createAdminClient();
    const { orgId, sourceType, sourceId, title, description, category, suggestedLikelihood, suggestedImpact } = event.data;

    const isDuplicate = await step.run('check-duplicate', async () => {
      const { data } = await supabase
        .from('risk_register')
        .select('id')
        .eq('source_type', sourceType as 'vendor_assessment' | 'compliance_gap' | 'change_event' | 'contract_non_compliance' | 'manual')
        .eq('source_id', sourceId)
        .neq('status', 'closed')
        .limit(1);

      return data && data.length > 0;
    });

    if (isDuplicate) {
      return { success: false, reason: 'Duplicate risk exists' };
    }

    const risk = await step.run('create-risk', async () => {
      const { data } = await supabase
        .from('risk_register')
        .insert({
          org_id: orgId,
          title,
          description,
          category: category as 'operational' | 'compliance' | 'security' | 'financial' | 'strategic' | 'vendor' | 'legal',
          source_type: sourceType as 'vendor_assessment' | 'compliance_gap' | 'change_event' | 'contract_non_compliance' | 'manual',
          source_id: sourceId,
          likelihood: suggestedLikelihood,
          impact: suggestedImpact,
          status: 'open',
        })
        .select()
        .single();

      return data;
    });

    await step.run('notify-admins', async () => {
      const { data: admins } = await supabase
        .from('org_members')
        .select('user_id')
        .eq('org_id', orgId)
        .in('role', ['owner', 'admin']);

      for (const admin of admins ?? []) {
        await supabase.from('notifications').insert({
          org_id: orgId,
          user_id: admin.user_id,
          type: 'risk_auto_created',
          title: 'Risk Auto-Created',
          message: `A new risk "${title}" was automatically added from ${sourceType.replace(/_/g, ' ')}.`,
        });
      }
    });

    return { success: true, riskId: risk?.id };
  }
);

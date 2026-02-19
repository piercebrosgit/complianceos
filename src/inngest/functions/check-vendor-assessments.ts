import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const checkVendorAssessments = inngest.createFunction(
  {
    id: 'check-vendor-assessments',
    name: 'Check Vendor Assessment Due Dates',
    retries: 1,
  },
  { cron: '0 7 * * 1' },
  async ({ step }) => {
    const supabase = createAdminClient();

    const dueVendors = await step.run('query-due-vendors', async () => {
      const sevenDaysOut = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const { data } = await supabase
        .from('vendors')
        .select('id, org_id, name, next_assessment_due, created_by')
        .in('status', ['active', 'approved'])
        .lte('next_assessment_due', sevenDaysOut.toISOString())
        .gte('next_assessment_due', new Date().toISOString());

      return data ?? [];
    });

    const notificationCount = await step.run('create-notifications', async () => {
      let count = 0;
      const today = new Date().toISOString().split('T')[0];

      for (const vendor of dueVendors) {
        if (!vendor.created_by) continue;

        const { data: existing } = await supabase
          .from('notifications')
          .select('id')
          .eq('type', 'vendor_assessment_due')
          .eq('org_id', vendor.org_id)
          .gte('created_at', today)
          .limit(1);

        if (existing && existing.length > 0) continue;

        const daysUntilDue = Math.ceil(
          (new Date(vendor.next_assessment_due!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        );

        await supabase.from('notifications').insert({
          org_id: vendor.org_id,
          user_id: vendor.created_by,
          type: 'vendor_assessment_due',
          title: 'Vendor Assessment Due',
          message: `Assessment for "${vendor.name}" is due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}.`,
        });
        count++;
      }

      return count;
    });

    return { success: true, dueCount: dueVendors.length, notificationsSent: notificationCount };
  }
);

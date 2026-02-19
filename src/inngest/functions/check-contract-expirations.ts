import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const checkContractExpirations = inngest.createFunction(
  {
    id: 'check-contract-expirations',
    name: 'Check Contract Expirations',
    retries: 1,
  },
  { cron: '0 6 * * *' },
  async ({ step }) => {
    const supabase = createAdminClient();

    // Step 1: Query contracts expiring within 30 days
    const expiring = await step.run('query-expiring-contracts', async () => {
      const now = new Date();
      const thirtyDaysOut = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      const { data: contracts } = await supabase
        .from('contracts')
        .select('id, org_id, owner_id, title, expiration_date, renewal_notice_days')
        .in('status', ['active', 'renewed'])
        .lte('expiration_date', thirtyDaysOut.toISOString().split('T')[0])
        .gte('expiration_date', now.toISOString().split('T')[0]);

      return contracts ?? [];
    });

    // Step 2: Create notifications for expiring contracts (batch queries)
    const notificationCount = await step.run('create-notifications', async () => {
      if (expiring.length === 0) return 0;

      const today = new Date().toISOString().split('T')[0];
      const contractIds = expiring.map((c) => c.id);

      // Batch fetch all existing notifications for these contracts today
      const { data: existingNotifs } = await supabase
        .from('notifications')
        .select('contract_id')
        .in('contract_id', contractIds)
        .eq('type', 'contract_expiring')
        .gte('created_at', today);

      const alreadyNotified = new Set((existingNotifs ?? []).map((n) => n.contract_id));

      // Build all notifications to insert
      const notificationsToInsert: Array<{
        org_id: string;
        user_id: string;
        type: string;
        title: string;
        message: string;
        contract_id: string;
      }> = [];

      for (const contract of expiring) {
        if (alreadyNotified.has(contract.id)) continue;
        // Skip contracts without an owner to notify
        if (!contract.owner_id) continue;

        const daysUntilExpiry = Math.ceil(
          (new Date(contract.expiration_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        );

        notificationsToInsert.push({
          org_id: contract.org_id,
          user_id: contract.owner_id as string,
          type: 'contract_expiring',
          title: 'Contract Expiring Soon',
          message: `"${contract.title}" expires in ${daysUntilExpiry} day${daysUntilExpiry === 1 ? '' : 's'}.`,
          contract_id: contract.id,
        });
      }

      // Batch insert all notifications at once
      if (notificationsToInsert.length > 0) {
        await supabase.from('notifications').insert(notificationsToInsert);
      }

      return notificationsToInsert.length;
    });

    return { success: true, expiringCount: expiring.length, notificationsSent: notificationCount };
  }
);

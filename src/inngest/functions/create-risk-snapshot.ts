import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const createRiskSnapshot = inngest.createFunction(
  {
    id: 'create-risk-snapshot',
    name: 'Create Monthly Risk Snapshot',
    retries: 1,
  },
  { cron: '0 2 1 * *' },
  async ({ step }) => {
    const supabase = createAdminClient();

    const orgIds = await step.run('query-orgs', async () => {
      const { data } = await supabase
        .from('risk_register')
        .select('org_id')
        .neq('status', 'closed');

      const unique = [...new Set((data ?? []).map((r) => r.org_id))];
      return unique;
    });

    const snapshotCount = await step.run('create-snapshots', async () => {
      let count = 0;
      const today = new Date().toISOString().split('T')[0];

      for (const orgId of orgIds) {
        const { data: risks } = await supabase
          .from('risk_register')
          .select('*')
          .eq('org_id', orgId);

        if (!risks || risks.length === 0) continue;

        const openRisks = risks.filter((r) => r.status !== 'closed');
        const scores = openRisks.map((r) => r.risk_score ?? 0);
        const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

        const byCategory: Record<string, number> = {};
        for (const r of openRisks) {
          byCategory[r.category] = (byCategory[r.category] || 0) + 1;
        }

        // Count by risk level using the score
        let critical = 0, high = 0, medium = 0, low = 0;
        for (const r of openRisks) {
          const s = r.risk_score ?? 0;
          if (s >= 20) critical++;
          else if (s >= 12) high++;
          else if (s >= 6) medium++;
          else low++;
        }

        await supabase.from('risk_snapshots').upsert({
          org_id: orgId,
          snapshot_date: today,
          total_risks: risks.length,
          open_risks: openRisks.length,
          critical_risks: critical,
          high_risks: high,
          medium_risks: medium,
          low_risks: low,
          avg_risk_score: Math.round(avgScore * 10) / 10,
          by_category: byCategory,
        }, { onConflict: 'org_id,snapshot_date' });

        count++;
      }

      return count;
    });

    return { success: true, orgCount: orgIds.length, snapshotsCreated: snapshotCount };
  }
);

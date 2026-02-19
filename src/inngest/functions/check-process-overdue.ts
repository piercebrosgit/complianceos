import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const checkProcessOverdue = inngest.createFunction(
  {
    id: 'check-process-overdue',
    name: 'Check GRC Process Overdue Runs',
    retries: 1,
  },
  { cron: '0 7 * * *' },
  async ({ step }) => {
    const supabase = createAdminClient();

    // Step 1: Find overdue runs
    const overdueRuns = await step.run('query-overdue-runs', async () => {
      const { data } = await supabase
        .from('grc_process_runs')
        .select('id, process_id, org_id, period_label, due_at, status')
        .in('status', ['pending', 'in_progress'])
        .lt('due_at', new Date().toISOString());

      return data ?? [];
    });

    // Step 2: Mark overdue and notify (batch queries instead of N+1)
    const notified = await step.run('mark-overdue-and-notify', async () => {
      if (overdueRuns.length === 0) return 0;

      const runIds = overdueRuns.map((r) => r.id);
      const processIds = [...new Set(overdueRuns.map((r) => r.process_id))];

      // Batch update all overdue runs at once
      await supabase
        .from('grc_process_runs')
        .update({
          status: 'overdue' as const,
          updated_at: new Date().toISOString(),
        })
        .in('id', runIds);

      // Batch fetch all process details
      const { data: processes } = await supabase
        .from('grc_processes')
        .select('id, title, owner_id')
        .in('id', processIds);

      const processMap = new Map<string, { title: string; owner_id: string | null }>();
      for (const p of processes ?? []) {
        processMap.set(p.id, { title: p.title, owner_id: p.owner_id });
      }

      // Batch fetch existing notifications to dedup
      const { data: existingNotifs } = await supabase
        .from('notifications')
        .select('message')
        .eq('type', 'process_overdue')
        .in('user_id', (processes ?? []).filter((p) => p.owner_id).map((p) => p.owner_id!));

      const existingMessages = new Set((existingNotifs ?? []).map((n) => n.message));

      // Build notifications to insert
      const notificationsToInsert: Array<{
        org_id: string;
        user_id: string;
        type: string;
        title: string;
        message: string;
      }> = [];

      for (const run of overdueRuns) {
        const process = processMap.get(run.process_id);
        if (!process?.owner_id) continue;

        const message = `"${process.title}" run for ${run.period_label} is past due (${run.id}).`;
        // Check if a notification with this run ID already exists
        const alreadyNotified = existingMessages.has(message);
        if (!alreadyNotified) {
          notificationsToInsert.push({
            org_id: run.org_id,
            user_id: process.owner_id,
            type: 'process_overdue',
            title: 'GRC Process Overdue',
            message,
          });
        }
      }

      if (notificationsToInsert.length > 0) {
        await supabase.from('notifications').insert(notificationsToInsert);
      }

      return notificationsToInsert.length;
    });

    // Step 3: Create next runs for processes missing them (batch queries)
    const created = await step.run('create-next-runs', async () => {
      const { data: processes } = await supabase
        .from('grc_processes')
        .select('id, org_id, frequency, title, checklist_template')
        .eq('is_template', false);

      if (!processes || processes.length === 0) return 0;

      // Batch fetch all active runs to check which processes already have them
      const processIds = processes.map((p) => p.id);
      const { data: activeRuns } = await supabase
        .from('grc_process_runs')
        .select('process_id')
        .in('process_id', processIds)
        .in('status', ['pending', 'in_progress']);

      const processesWithActiveRuns = new Set((activeRuns ?? []).map((r) => r.process_id));

      // Build new runs and process updates
      const runsToInsert: Array<{
        process_id: string;
        org_id: string;
        period_label: string;
        due_at: string;
        checklist_state: Array<{ label: string; checked: boolean }>;
      }> = [];
      const processUpdates: Array<{ id: string; next_due_at: string }> = [];

      const now = new Date();

      for (const proc of processes) {
        if (processesWithActiveRuns.has(proc.id)) continue;

        // Calculate next due date based on frequency
        let dueAt: Date;
        let periodLabel: string;

        switch (proc.frequency) {
          case 'daily':
            dueAt = new Date(now);
            dueAt.setDate(dueAt.getDate() + 1);
            dueAt.setHours(17, 0, 0, 0);
            periodLabel = dueAt.toISOString().split('T')[0];
            break;
          case 'weekly': {
            dueAt = new Date(now);
            const dayOfWeek = dueAt.getDay();
            const daysUntilFriday = (5 - dayOfWeek + 7) % 7 || 7;
            dueAt.setDate(dueAt.getDate() + daysUntilFriday);
            dueAt.setHours(17, 0, 0, 0);
            const weekNum = Math.ceil(((dueAt.getTime() - new Date(dueAt.getFullYear(), 0, 1).getTime()) / 86400000 + 1) / 7);
            periodLabel = `${dueAt.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
            break;
          }
          case 'monthly':
            dueAt = new Date(now.getFullYear(), now.getMonth() + 1, 0, 17, 0, 0);
            periodLabel = `${dueAt.getFullYear()}-${String(dueAt.getMonth() + 1).padStart(2, '0')}`;
            break;
          case 'quarterly': {
            const currentQ = Math.floor(now.getMonth() / 3);
            const nextQMonth = (currentQ + 1) * 3;
            dueAt = new Date(now.getFullYear(), nextQMonth, 0, 17, 0, 0);
            if (nextQMonth > 11) {
              dueAt = new Date(now.getFullYear() + 1, nextQMonth - 12, 0, 17, 0, 0);
            }
            periodLabel = `${dueAt.getFullYear()}-Q${Math.floor(dueAt.getMonth() / 3) + 1}`;
            break;
          }
          case 'semi_annual': {
            const halfYear = now.getMonth() < 6 ? 6 : 12;
            dueAt = new Date(now.getFullYear(), halfYear, 0, 17, 0, 0);
            if (halfYear === 12) {
              dueAt = new Date(now.getFullYear(), 11, 31, 17, 0, 0);
            }
            periodLabel = `${dueAt.getFullYear()}-H${now.getMonth() < 6 ? 1 : 2}`;
            break;
          }
          case 'annual':
            dueAt = new Date(now.getFullYear(), 11, 31, 17, 0, 0);
            if (dueAt <= now) {
              dueAt = new Date(now.getFullYear() + 1, 11, 31, 17, 0, 0);
            }
            periodLabel = `${dueAt.getFullYear()}`;
            break;
          default:
            continue;
        }

        const template = (proc.checklist_template as Array<{ label: string }>) ?? [];
        const checklistState = template.map((t) => ({
          label: t.label,
          checked: false,
        }));

        runsToInsert.push({
          process_id: proc.id,
          org_id: proc.org_id,
          period_label: periodLabel,
          due_at: dueAt.toISOString(),
          checklist_state: checklistState,
        });

        processUpdates.push({ id: proc.id, next_due_at: dueAt.toISOString() });
      }

      // Batch insert all new runs
      if (runsToInsert.length > 0) {
        await supabase.from('grc_process_runs').insert(runsToInsert);
      }

      // Batch update next_due_at on processes
      if (processUpdates.length > 0) {
        await Promise.all(
          processUpdates.map((u) =>
            supabase.from('grc_processes').update({ next_due_at: u.next_due_at }).eq('id', u.id)
          )
        );
      }

      return runsToInsert.length;
    });

    return { overdueMarked: overdueRuns.length, notificationsSent: notified, newRunsCreated: created };
  }
);

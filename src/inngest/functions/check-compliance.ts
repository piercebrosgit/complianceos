import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/admin';

export const checkCompliance = inngest.createFunction(
  {
    id: 'check-compliance-weekly',
    name: 'Weekly Compliance Check',
    retries: 1,
  },
  { cron: '0 5 * * 1' },
  async ({ step }) => {
    const supabase = createAdminClient();

    // Step 1: Get active orgs with compliance mappings
    const orgs = await step.run('get-active-orgs', async () => {
      const { data } = await supabase
        .from('compliance_mappings')
        .select('org_id')
        .limit(1000);

      const uniqueOrgIds = [...new Set((data ?? []).map((r) => r.org_id))];
      return uniqueOrgIds;
    });

    let totalAssessments = 0;
    let totalNotifications = 0;

    // Step 2: Process each org
    for (const orgId of orgs) {
      const result = await step.run(`assess-org-${orgId}`, async () => {
        // Get all mappings for this org
        const { data: mappings } = await supabase
          .from('compliance_mappings')
          .select('*')
          .eq('org_id', orgId);

        if (!mappings || mappings.length === 0) return { assessments: 0, notifications: 0 };

        // Group by standard_id (or 'general' if no standard)
        const grouped: Record<string, typeof mappings> = {};
        for (const m of mappings) {
          const key = m.standard_id ?? 'general';
          if (!grouped[key]) grouped[key] = [];
          grouped[key].push(m);
        }

        // Batch-fetch all referenced standards upfront (instead of N+1 per standard)
        const standardIds = Object.keys(grouped).filter((k) => k !== 'general');
        const frameworkMap = new Map<string, string>();
        if (standardIds.length > 0) {
          const { data: standards } = await supabase
            .from('standards')
            .select('id, framework')
            .in('id', standardIds);
          for (const s of standards ?? []) {
            frameworkMap.set(s.id, s.framework);
          }
        }

        let assessmentCount = 0;
        let gapCount = 0;

        for (const [standardKey, group] of Object.entries(grouped)) {
          const total = group.length;
          const full = group.filter((m) => m.coverage_status === 'full').length;
          const partial = group.filter((m) => m.coverage_status === 'partial').length;
          const compensating = group.filter((m) => m.coverage_status === 'compensating').length;
          const notApplicable = group.filter((m) => m.coverage_status === 'not_applicable').length;
          const gaps = group.filter((m) => m.coverage_status === 'none').length;

          const applicable = total - notApplicable;
          const score = applicable > 0
            ? Math.round(((full * 1.0 + partial * 0.5 + compensating * 0.75) / applicable) * 100)
            : 0;

          const controlScores = group.map((m) => ({
            control_id: m.control_id,
            control_title: m.control_title,
            coverage_status: m.coverage_status,
            policy_id: m.policy_id,
          }));

          // Determine framework name from batch-fetched standards map
          const framework = standardKey !== 'general'
            ? (frameworkMap.get(standardKey) ?? 'unknown')
            : 'general';

          await supabase.from('compliance_assessments').insert({
            org_id: orgId,
            framework,
            standard_id: standardKey !== 'general' ? standardKey : null,
            assessment_type: 'automated',
            assessment_date: new Date().toISOString(),
            overall_score: score,
            total_controls: total,
            covered_controls: full,
            partial_controls: partial,
            compensating_controls: compensating,
            not_applicable_controls: notApplicable,
            gap_count: gaps,
            control_scores: controlScores,
          });

          assessmentCount++;
          gapCount += gaps;
        }

        // Notify org admins if gaps exist (deduplicate: 1 per week)
        let notificationCount = 0;
        if (gapCount > 0) {
          const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
          const { data: recentNotifs } = await supabase
            .from('notifications')
            .select('id')
            .eq('org_id', orgId)
            .eq('type', 'non_compliance_detected')
            .gte('created_at', weekAgo)
            .limit(1);

          if (!recentNotifs || recentNotifs.length === 0) {
            // Get org admins
            const { data: admins } = await supabase
              .from('org_members')
              .select('user_id')
              .eq('org_id', orgId)
              .in('role', ['owner', 'admin']);

            for (const admin of admins ?? []) {
              await supabase.from('notifications').insert({
                org_id: orgId,
                user_id: admin.user_id,
                type: 'non_compliance_detected',
                title: 'Compliance Gaps Detected',
                message: `Automated compliance assessment found ${gapCount} control gap${gapCount !== 1 ? 's' : ''} across your frameworks.`,
              });
              notificationCount++;
            }
          }
        }

        return { assessments: assessmentCount, notifications: notificationCount };
      });

      totalAssessments += result.assessments;
      totalNotifications += result.notifications;
    }

    return {
      success: true,
      orgsProcessed: orgs.length,
      assessmentsCreated: totalAssessments,
      notificationsSent: totalNotifications,
    };
  }
);

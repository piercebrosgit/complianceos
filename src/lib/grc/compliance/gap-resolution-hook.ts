/**
 * Gap Resolution Hook
 *
 * When a policy goes live (status → published/active):
 * 1. Re-run mapPolicyToRequirements(policyId)
 * 2. Mark matching gap_analysis_results as resolved
 * 3. Mark matching remediation_items as completed
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { mapPolicyToRequirements } from './policy-mapper'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * Call this when a document's status changes to 'published' or 'active'.
 */
export async function onPolicyPublished(policyId: string): Promise<{
  mappings_created: number
  gaps_resolved: number
  remediation_completed: number
}> {
  const supabase = createAdminClient()

  // 1. Re-run policy-to-requirement mapping
  const mappingResult = await mapPolicyToRequirements(policyId)

  // 2. Get the policy's domain to find matching gaps
  const { data: policy }: any = await supabase
    .from('documents' as any)
    .select('policy_domain')
    .eq('id', policyId)
    .single()

  if (!policy?.policy_domain) {
    return {
      mappings_created: mappingResult.created,
      gaps_resolved: 0,
      remediation_completed: 0,
    }
  }

  const domain = policy.policy_domain

  // 3. Mark matching open gaps as resolved
  const now = new Date().toISOString()
  const { data: resolvedGaps }: any = await supabase
    .from('gap_analysis_results' as any)
    .update({
      status: 'resolved',
      resolved_at: now,
      updated_at: now,
    })
    .eq('org_id', DEFAULT_ORG_ID)
    .eq('suggested_policy_domain', domain)
    .in('status', ['open', 'in_progress'])
    .select('id')

  const gaps_resolved = resolvedGaps?.length || 0

  // 4. Mark matching remediation items as completed
  const { data: completedItems }: any = await supabase
    .from('remediation_items' as any)
    .update({
      status: 'completed',
      target_policy_id: policyId,
      completed_at: now,
      updated_at: now,
    })
    .eq('org_id', DEFAULT_ORG_ID)
    .eq('target_policy_domain', domain)
    .in('status', ['pending', 'in_progress'])
    .select('id')

  const remediation_completed = completedItems?.length || 0

  return {
    mappings_created: mappingResult.created,
    gaps_resolved,
    remediation_completed,
  }
}

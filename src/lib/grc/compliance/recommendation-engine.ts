/**
 * Recommendation Engine — Transforms raw compliance gaps into policy-centric recommendations.
 *
 * Groups gaps by ISO 27001 domain and produces ~6-10 actionable recommendations:
 * - activate_draft: draft policy exists, just needs activation
 * - edit_existing: active policy exists but doesn't cover all requirements
 * - create_new: no policy for this domain
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates'
import type { EnhancedGap } from './gap-analyzer'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RecommendationType = 'activate_draft' | 'edit_existing' | 'create_new'

export interface PolicyRecommendation {
  id: string
  type: RecommendationType
  domain: string
  domain_label: string
  title: string
  description: string
  policy_id: string | null
  policy_title: string | null
  gap_ids: string[]
  gap_count: number
  frameworks: string[]
  priority: 'critical' | 'high' | 'medium' | 'low'
  effort: 'low' | 'medium' | 'high'
  uncovered_requirements: Array<{ control_id: string; title: string; framework: string }>
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function domainLabel(domain: string): string {
  return domain.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function highestSeverity(severities: string[]): PolicyRecommendation['priority'] {
  const order = ['critical', 'high', 'medium', 'low']
  for (const s of order) {
    if (severities.includes(s)) return s as PolicyRecommendation['priority']
  }
  return 'medium'
}

// ---------------------------------------------------------------------------
// Main engine
// ---------------------------------------------------------------------------

export async function buildPolicyRecommendations(
  gaps: EnhancedGap[]
): Promise<PolicyRecommendation[]> {
  const supabase = createAdminClient()

  // 1. Fetch all documents with policy_domain and status
  const { data: allDocs }: any = await supabase
    .from('documents' as any)
    .select('id, title, policy_domain, status')
    .eq('org_id', DEFAULT_ORG_ID)

  // 2. Build domain → policy map
  const policiesByDomain = new Map<string, { id: string; title: string; status: string }>()
  for (const doc of allDocs || []) {
    if (!doc.policy_domain) continue
    const existing = policiesByDomain.get(doc.policy_domain)
    // Prefer active over draft
    const docStatus = doc.status || 'draft'
    const isActive = docStatus !== 'draft' && docStatus !== 'generating'
    if (!existing || (isActive && !isActiveStatus(existing.status))) {
      policiesByDomain.set(doc.policy_domain, {
        id: doc.id,
        title: doc.title,
        status: docStatus,
      })
    }
  }

  // 3. Group gaps by suggested_policy_domain (only policy_mapping gaps)
  const gapsByDomain = new Map<string, EnhancedGap[]>()
  for (const gap of gaps) {
    if (!gap.suggested_policy_domain) continue
    // Focus on policy-level gaps (mapping + control gaps with domains)
    if (!gapsByDomain.has(gap.suggested_policy_domain)) {
      gapsByDomain.set(gap.suggested_policy_domain, [])
    }
    gapsByDomain.get(gap.suggested_policy_domain)!.push(gap)
  }

  // 4. Build recommendations per domain
  const recommendations: PolicyRecommendation[] = []

  for (const [domain, domainGaps] of gapsByDomain) {
    const policy = policiesByDomain.get(domain)
    const template = POLICY_TEMPLATES.find(t => t.domain === domain)
    const label = template?.display_name || domainLabel(domain)
    const frameworks = [...new Set(domainGaps.map(g => g.framework))]
    const priority = highestSeverity(domainGaps.map(g => g.severity))

    const uncovered = domainGaps.map(g => ({
      control_id: g.control_ref,
      title: g.requirement_title,
      framework: g.framework,
    }))

    let type: RecommendationType
    let title: string
    let description: string
    let effort: PolicyRecommendation['effort']
    let policyId: string | null = null
    let policyTitle: string | null = null

    if (policy && !isActiveStatus(policy.status)) {
      // Draft policy exists → activate
      type = 'activate_draft'
      title = `Activate ${label} Policy`
      description = `"${policy.title}" is in draft and covers ${domainGaps.length} uncovered requirement${domainGaps.length !== 1 ? 's' : ''}. Activating it will resolve these gaps across ${frameworks.join(', ')}.`
      effort = 'low'
      policyId = policy.id
      policyTitle = policy.title
    } else if (policy && isActiveStatus(policy.status)) {
      // Active policy exists but gaps remain → edit
      type = 'edit_existing'
      title = `Edit ${label} Policy`
      description = `"${policy.title}" is active but ${domainGaps.length} requirement${domainGaps.length !== 1 ? 's' : ''} remain uncovered. AI can generate edits to address gaps in ${frameworks.join(', ')}.`
      effort = 'medium'
      policyId = policy.id
      policyTitle = policy.title
    } else {
      // No policy → create new
      type = 'create_new'
      title = `Create ${label} Policy`
      description = `No policy exists for ${label.toLowerCase()}. ${domainGaps.length} requirement${domainGaps.length !== 1 ? 's' : ''} across ${frameworks.join(', ')} need coverage.`
      effort = 'high'
    }

    recommendations.push({
      id: crypto.randomUUID(),
      type,
      domain,
      domain_label: label,
      title,
      description,
      policy_id: policyId,
      policy_title: policyTitle,
      gap_ids: domainGaps.map(g => g.id),
      gap_count: domainGaps.length,
      frameworks,
      priority,
      effort,
      uncovered_requirements: uncovered,
    })
  }

  // 5. No two recommendations for same domain (handled by Map grouping above)

  // 6. Sort: priority desc, then gap count desc
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
  recommendations.sort((a, b) => {
    const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
    if (pDiff !== 0) return pDiff
    return b.gap_count - a.gap_count
  })

  return recommendations
}

function isActiveStatus(status: string): boolean {
  return status !== 'draft' && status !== 'generating'
}

/**
 * Enhanced Gap Analyzer — Three-Source Gap Analysis Engine
 *
 * Combines three gap sources:
 * 1. Policy mapping gaps — existing getOrganizationalGaps() from policy-mapper.ts
 * 2. Control assessment gaps — "No" answers / low maturity from Step 7 responses
 * 3. Document evidence gaps — AI findings from batch analysis
 *
 * Groups related gaps into actionable remediation items.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { getOrganizationalGaps, mapAllPolicies } from './policy-mapper'
import {
  CONTROL_QUESTION_BANKS,
  type ControlQuestion,
} from '@/lib/grc/config/control-question-bank'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EnhancedGap {
  id: string
  gap_type: 'missing_policy' | 'inadequate_policy' | 'missing_control' | 'missing_process' | 'document_finding'
  severity: 'critical' | 'high' | 'medium' | 'low'
  framework: string
  control_ref: string
  requirement_title: string
  description: string
  reason: string
  remediation: string
  source: 'policy_mapping' | 'control_assessment' | 'document_analysis'
  suggested_action: 'create_policy' | 'update_policy' | 'implement_control' | 'update_process'
  existing_policy_id: string | null
  suggested_policy_domain: string | null
  draft_policies: Array<{ id: string; title: string }> | null
  status: string
}

export interface RemediationItem {
  id: string
  title: string
  description: string
  action_type: 'create_policy' | 'update_policy' | 'implement_control' | 'review_document'
  target_policy_domain: string | null
  target_policy_id: string | null
  gap_ids: string[]
  priority: 'critical' | 'high' | 'medium' | 'low'
  effort_estimate: 'low' | 'medium' | 'high'
  frameworks_addressed: string[]
  status: 'pending' | 'in_progress' | 'completed' | 'dismissed'
}

// ---------------------------------------------------------------------------
// Framework display name normalization
// ---------------------------------------------------------------------------

const FRAMEWORK_DISPLAY_NAMES: Record<string, string> = {
  iso27001: 'ISO 27001',
  soc2: 'SOC 2',
  pci_dss: 'PCI DSS',
  gdpr: 'GDPR',
  hipaa: 'HIPAA',
  pipeda: 'PIPEDA',
  nist_csf: 'NIST CSF 2.0',
  nist_800_53: 'NIST 800-53',
  ccpa: 'CCPA/CPRA',
  sox: 'SOX',
  // Already display-ready names map to themselves
  'ISO 27001': 'ISO 27001',
  'SOC 2': 'SOC 2',
  'PCI DSS': 'PCI DSS',
  'GDPR': 'GDPR',
  'HIPAA': 'HIPAA',
  'PIPEDA': 'PIPEDA',
  'NIST CSF 2.0': 'NIST CSF 2.0',
  'NIST 800-53': 'NIST 800-53',
  'CCPA/CPRA': 'CCPA/CPRA',
  'SOX': 'SOX',
}

function normalizeFrameworkName(fw: string): string {
  return FRAMEWORK_DISPLAY_NAMES[fw] || fw
}

// ---------------------------------------------------------------------------
// Severity calculation
// ---------------------------------------------------------------------------

function weightToSeverity(weight: number): EnhancedGap['severity'] {
  if (weight >= 5) return 'critical'
  if (weight >= 4) return 'high'
  if (weight >= 2) return 'medium'
  return 'low'
}

function gapCountToEffort(count: number): RemediationItem['effort_estimate'] {
  if (count >= 5) return 'high'
  if (count >= 2) return 'medium'
  return 'low'
}

function highestSeverity(severities: string[]): RemediationItem['priority'] {
  const order = ['critical', 'high', 'medium', 'low']
  for (const s of order) {
    if (severities.includes(s)) return s as RemediationItem['priority']
  }
  return 'medium'
}

function domainLabel(domain: string): string {
  return domain.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

// ---------------------------------------------------------------------------
// Control assessment gap detection
// ---------------------------------------------------------------------------

function isNegativeResponse(question: ControlQuestion, response: any): boolean {
  if (response === undefined || response === null || response === '') return false

  switch (question.question_type) {
    case 'yes_no':
      return response === false

    case 'maturity':
      return ['Not Implemented', 'Initial'].includes(response)

    case 'frequency':
      return ['Never', 'Ad-hoc'].includes(response)

    case 'select':
      if (question.options && question.options.length > 0) {
        return response === question.options[0]
      }
      return false

    default:
      return false
  }
}

// ---------------------------------------------------------------------------
// Compute gaps from all sources (no DB persistence required)
// ---------------------------------------------------------------------------

export async function computeGapsFromSources(): Promise<{
  gaps: EnhancedGap[]
  remediation_items: RemediationItem[]
}> {
  const supabase = createAdminClient()
  const allGaps: EnhancedGap[] = []

  // NOTE: mapAllPolicies() is NOT called here — it's too slow for page loads
  // (~500 individual DB roundtrips). Mappings are refreshed by:
  // 1. PATCH /documents/:id with status=active/complete (activation trigger)
  // 2. POST /compliance/gaps/analyze ("Run Analysis" button)

  // Pre-fetch active policies grouped by domain so gap recommendations
  // can say "update existing policy" instead of "create a new one".
  // Try with status column; if missing, treat all as active.
  const activePoliciesByDomain = new Map<string, { id: string; title: string }>()
  try {
    let policyList: any[] | null = null
    const { data: withStatus, error: stErr }: any = await supabase
      .from('documents' as any)
      .select('id, title, policy_domain, status')
      .not('policy_domain', 'is', null)

    if (!stErr && withStatus) {
      policyList = withStatus
    } else {
      // Fallback: no status column
      const { data: noStatus }: any = await supabase
        .from('documents' as any)
        .select('id, title, policy_domain')
        .not('policy_domain', 'is', null)
      policyList = (noStatus || []).map((p: any) => ({ ...p, status: 'active' }))
    }

    if (policyList) {
      for (const p of policyList) {
        const st = p.status || 'draft'
        // Prefer active policies; fall back to draft if no active exists
        if (p.policy_domain) {
          const existing = activePoliciesByDomain.get(p.policy_domain)
          if (!existing || (st !== 'draft' && st !== 'generating')) {
            activePoliciesByDomain.set(p.policy_domain, { id: p.id, title: p.title })
          }
        }
      }
    }
  } catch {
    // Non-blocking
  }

  // ---- Source 1: Policy mapping gaps ----
  try {
    const policyGaps = await getOrganizationalGaps()
    for (const gap of policyGaps) {
      const framework = normalizeFrameworkName(gap.regulation_name)
      const domain = gap.suggested_policy_domain
        ? domainLabel(gap.suggested_policy_domain)
        : 'an appropriate policy'

      const hasDrafts = gap.draft_policies && gap.draft_policies.length > 0
      const draftName = hasDrafts ? gap.draft_policies![0].title : null

      // Check if an active policy already exists for this domain
      const activePolicy = gap.suggested_policy_domain
        ? activePoliciesByDomain.get(gap.suggested_policy_domain)
        : null

      let reason: string
      let remediation: string
      let suggestedAction: EnhancedGap['suggested_action']
      let existingPolicyId: string | null

      // Build a requirement summary for context
      const reqDescription = gap.description && gap.description !== gap.title
        ? ` This requirement states: "${gap.description}".`
        : ''

      if (activePolicy) {
        // Active policy exists but doesn't cover this requirement
        reason = `Your "${activePolicy.title}" policy is active but does not address ${framework} requirement ${gap.control_id} (${gap.title}).${reqDescription} The policy needs additional sections or language specifically covering this requirement.`
        remediation = `Update "${activePolicy.title}" to add language addressing ${framework} requirement ${gap.control_id}. Consider adding a section that explicitly covers this obligation.`
        suggestedAction = 'update_policy'
        existingPolicyId = activePolicy.id
      } else if (hasDrafts) {
        reason = `A draft policy "${draftName}" exists that would cover ${framework} requirement ${gap.control_id} (${gap.title}), but it has not been activated yet.${reqDescription} Until this policy is active, this requirement remains uncovered.`
        remediation = `Review and activate "${draftName}" to resolve this gap. Once active, this policy will provide coverage for this requirement.`
        suggestedAction = 'update_policy'
        existingPolicyId = gap.draft_policies![0].id
      } else {
        reason = `No policy exists for the ${domain} domain. ${framework} requirement ${gap.control_id} (${gap.title}) is not covered by any active or draft policy.${reqDescription}`
        remediation = `Create a new ${domain} policy that addresses this requirement, then activate it.`
        suggestedAction = 'create_policy'
        existingPolicyId = null
      }

      allGaps.push({
        id: crypto.randomUUID(),
        gap_type: activePolicy ? 'inadequate_policy' : 'missing_policy',
        severity: activePolicy ? 'medium' : 'high',
        framework,
        control_ref: gap.control_id,
        requirement_title: gap.title,
        description: gap.description || gap.title,
        reason,
        remediation,
        source: 'policy_mapping',
        suggested_action: suggestedAction,
        existing_policy_id: existingPolicyId,
        suggested_policy_domain: gap.suggested_policy_domain,
        // Don't include draft_policies when an active policy exists — avoids
        // contradictory UI showing both "update active policy" and "activate draft"
        draft_policies: activePolicy ? null : gap.draft_policies,
        status: 'open',
      })
    }
  } catch (e) {
    console.error('Policy mapping gap analysis failed:', e)
  }

  // ---- Source 2: Control assessment gaps ----
  try {
    const { data: responses }: any = await supabase
      .from('control_assessment_responses' as any)
      .select('question_id, framework, control_ref, response')
      .eq('org_id', DEFAULT_ORG_ID)

    if (responses && responses.length > 0) {
      const questionMap = new Map<string, ControlQuestion>()
      for (const bank of CONTROL_QUESTION_BANKS) {
        for (const section of bank.sections) {
          for (const q of section.questions) {
            questionMap.set(q.id, q)
          }
        }
      }

      for (const resp of responses) {
        const question = questionMap.get(resp.question_id)
        if (!question) continue

        let parsedResponse: any
        try {
          parsedResponse = JSON.parse(resp.response)
        } catch {
          parsedResponse = resp.response
        }

        if (isNegativeResponse(question, parsedResponse)) {
          const framework = normalizeFrameworkName(question.framework)
          const responseText = typeof parsedResponse === 'boolean'
            ? (parsedResponse ? 'Yes' : 'No')
            : String(parsedResponse)

          allGaps.push({
            id: crypto.randomUUID(),
            gap_type: question.question_type === 'yes_no' ? 'missing_control' : 'missing_process',
            severity: weightToSeverity(question.weight),
            framework,
            control_ref: question.control_ref,
            requirement_title: question.question,
            description: question.help_text || question.question,
            reason: `During the onboarding assessment, this control was answered "${responseText}" — indicating the organization has not implemented this requirement for ${framework} (${question.control_ref}).`,
            remediation: question.question_type === 'yes_no'
              ? `Implement the required control: ${question.question.replace(/\?$/, '')}. Document the implementation in your ${domainLabel(question.domain)} policy and set it to Live.`
              : `Improve the maturity of this process. Current level: "${responseText}". Target: at least "Defined" or higher. Document progress in your ${domainLabel(question.domain)} policy.`,
            source: 'control_assessment',
            suggested_action: 'implement_control',
            existing_policy_id: null,
            suggested_policy_domain: question.domain,
            draft_policies: null,
            status: 'open',
          })
        }
      }
    }
  } catch (e) {
    console.error('Control assessment gap analysis failed:', e)
  }

  // ---- Source 3: Document analysis findings ----
  try {
    const { data: findings }: any = await supabase
      .from('document_analysis_findings' as any)
      .select('*')
      .eq('org_id', DEFAULT_ORG_ID)
      .eq('status', 'open')

    if (findings) {
      for (const finding of findings) {
        const framework = normalizeFrameworkName(finding.framework)
        allGaps.push({
          id: crypto.randomUUID(),
          gap_type: 'document_finding',
          severity: finding.severity || 'medium',
          framework,
          control_ref: finding.control_ref || '',
          requirement_title: finding.description,
          description: finding.excerpt || finding.description,
          reason: `AI analysis of an uploaded document identified a compliance issue related to ${framework}.`,
          remediation: finding.recommendation || 'Review the document and address the identified finding.',
          source: 'document_analysis',
          suggested_action: 'update_process',
          existing_policy_id: finding.document_id,
          suggested_policy_domain: null,
          draft_policies: null,
          status: 'open',
        })
      }
    }
  } catch {
    // Table may not exist yet — non-blocking
  }

  const remediation_items = buildRemediationItems(allGaps)
  return { gaps: allGaps, remediation_items }
}

// ---------------------------------------------------------------------------
// Summary for dashboard widget
// ---------------------------------------------------------------------------

export async function getGapAnalysisSummary() {
  const { gaps, remediation_items } = await computeGapsFromSources()

  const by_severity: Record<string, number> = {}
  const by_status: Record<string, number> = {}
  for (const g of gaps) {
    by_severity[g.severity] = (by_severity[g.severity] || 0) + 1
    by_status[g.status] = (by_status[g.status] || 0) + 1
  }

  const remediation_by_status: Record<string, number> = {}
  for (const r of remediation_items) {
    remediation_by_status[r.status] = (remediation_by_status[r.status] || 0) + 1
  }

  return {
    total_gaps: gaps.length,
    by_severity,
    by_status,
    remediation_items: remediation_items.length,
    remediation_by_status,
  }
}

// ---------------------------------------------------------------------------
// Legacy wrapper: compute + persist (for analyze endpoint)
// ---------------------------------------------------------------------------

export async function runEnhancedGapAnalysis(): Promise<{
  gaps: EnhancedGap[]
  remediation_items: RemediationItem[]
  diagnostics?: {
    mapping_result?: { policies_processed: number; total_created: number; total_updated: number; total_skipped: number }
    mapping_error?: string
    persist_error?: string
  }
}> {
  const diagnostics: NonNullable<Awaited<ReturnType<typeof runEnhancedGapAnalysis>>['diagnostics']> = {}

  // Refresh policy-regulation mappings before computing gaps
  try {
    diagnostics.mapping_result = await mapAllPolicies()
  } catch (e: any) {
    diagnostics.mapping_error = e?.message || String(e)
    console.error('Policy mapping refresh failed:', e)
  }

  const result = await computeGapsFromSources()

  // Try to persist — non-blocking if tables don't exist
  try {
    await persistGapResults(createAdminClient(), result.gaps, result.remediation_items)
  } catch (e: any) {
    diagnostics.persist_error = e?.message || String(e)
    console.warn('Gap persistence failed (tables may not exist):', e)
  }

  return { ...result, diagnostics }
}

// ---------------------------------------------------------------------------
// Group gaps into remediation items
// ---------------------------------------------------------------------------

function buildRemediationItems(gaps: EnhancedGap[]): RemediationItem[] {
  const items: RemediationItem[] = []

  const byDomain = new Map<string, EnhancedGap[]>()
  const controlGaps: EnhancedGap[] = []
  const docGaps: EnhancedGap[] = []

  for (const gap of gaps) {
    if (gap.suggested_action === 'create_policy' && gap.suggested_policy_domain) {
      const key = gap.suggested_policy_domain
      if (!byDomain.has(key)) byDomain.set(key, [])
      byDomain.get(key)!.push(gap)
    } else if (gap.source === 'document_analysis') {
      docGaps.push(gap)
    } else {
      controlGaps.push(gap)
    }
  }

  // "Create Policy" items per domain
  for (const [domain, domainGaps] of byDomain) {
    const label = domainLabel(domain)
    const frameworks = [...new Set(domainGaps.map(g => g.framework))]
    items.push({
      id: crypto.randomUUID(),
      title: `Create ${label} Policy`,
      description: `${domainGaps.length} requirement(s) need a ${label} policy to address gaps in: ${frameworks.join(', ')}`,
      action_type: 'create_policy',
      target_policy_domain: domain,
      target_policy_id: null,
      gap_ids: domainGaps.map(g => g.id),
      priority: highestSeverity(domainGaps.map(g => g.severity)),
      effort_estimate: gapCountToEffort(domainGaps.length),
      frameworks_addressed: frameworks,
      status: 'pending',
    })
  }

  // Group control gaps by framework + domain
  const controlByKey = new Map<string, EnhancedGap[]>()
  for (const gap of controlGaps) {
    const key = `${gap.framework}::${gap.suggested_policy_domain || 'general'}`
    if (!controlByKey.has(key)) controlByKey.set(key, [])
    controlByKey.get(key)!.push(gap)
  }

  for (const [key, keyGaps] of controlByKey) {
    const [framework, domain] = key.split('::')
    const label = domainLabel(domain)
    items.push({
      id: crypto.randomUUID(),
      title: `Implement ${label} Controls (${framework})`,
      description: `${keyGaps.length} control gap(s) identified in ${framework} for ${label}`,
      action_type: 'implement_control',
      target_policy_domain: domain === 'general' ? null : domain,
      target_policy_id: null,
      gap_ids: keyGaps.map(g => g.id),
      priority: highestSeverity(keyGaps.map(g => g.severity)),
      effort_estimate: gapCountToEffort(keyGaps.length),
      frameworks_addressed: [framework],
      status: 'pending',
    })
  }

  // Group document findings
  if (docGaps.length > 0) {
    const byDoc = new Map<string, EnhancedGap[]>()
    for (const gap of docGaps) {
      const key = gap.existing_policy_id || 'unknown'
      if (!byDoc.has(key)) byDoc.set(key, [])
      byDoc.get(key)!.push(gap)
    }

    for (const [docId, docFindings] of byDoc) {
      items.push({
        id: crypto.randomUUID(),
        title: `Review Document Findings (${docFindings.length} issues)`,
        description: `AI analysis found ${docFindings.length} issue(s) requiring review`,
        action_type: 'review_document',
        target_policy_domain: null,
        target_policy_id: docId === 'unknown' ? null : docId,
        gap_ids: docFindings.map(g => g.id),
        priority: highestSeverity(docFindings.map(g => g.severity)),
        effort_estimate: gapCountToEffort(docFindings.length),
        frameworks_addressed: [...new Set(docFindings.map(g => g.framework))],
        status: 'pending',
      })
    }
  }

  return items
}

// ---------------------------------------------------------------------------
// Persist results to database (optional — tables may not exist)
// ---------------------------------------------------------------------------

async function persistGapResults(
  supabase: ReturnType<typeof createAdminClient>,
  gaps: EnhancedGap[],
  items: RemediationItem[]
) {
  await supabase
    .from('gap_analysis_results' as any)
    .delete()
    .eq('org_id', DEFAULT_ORG_ID)
    .in('status', ['open', 'in_progress'])

  if (gaps.length > 0) {
    const rows = gaps.map(g => ({
      id: g.id,
      org_id: DEFAULT_ORG_ID,
      gap_type: g.gap_type,
      severity: g.severity,
      framework: g.framework,
      control_ref: g.control_ref,
      requirement_title: g.requirement_title,
      description: g.description,
      source: g.source,
      suggested_policy_domain: g.suggested_policy_domain,
      suggested_action: g.suggested_action,
      existing_policy_id: g.existing_policy_id,
      status: 'open',
    }))

    for (let i = 0; i < rows.length; i += 50) {
      await supabase
        .from('gap_analysis_results' as any)
        .insert(rows.slice(i, i + 50))
    }
  }

  await supabase
    .from('remediation_items' as any)
    .delete()
    .eq('org_id', DEFAULT_ORG_ID)
    .eq('status', 'pending')

  if (items.length > 0) {
    const rows = items.map(item => ({
      id: item.id,
      org_id: DEFAULT_ORG_ID,
      title: item.title,
      description: item.description,
      action_type: item.action_type,
      target_policy_domain: item.target_policy_domain,
      target_policy_id: item.target_policy_id,
      gap_ids: item.gap_ids,
      effort_estimate: item.effort_estimate,
      priority: item.priority,
      frameworks_addressed: item.frameworks_addressed,
      status: item.status,
    }))

    for (let i = 0; i < rows.length; i += 50) {
      await supabase
        .from('remediation_items' as any)
        .insert(rows.slice(i, i + 50))
    }
  }
}

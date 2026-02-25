import { NextRequest, NextResponse } from 'next/server'
import { computeGapsFromSources } from '@/lib/grc/compliance/gap-analyzer'
import { getOrganizationalGaps } from '@/lib/grc/compliance/policy-mapper'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * GET /api/v1/compliance/gaps
 *
 * ?enhanced=true — computes full 3-source gap analysis on the fly
 * ?debug=true — include diagnostic data in response
 * ?status=open — filter by status (open, in_progress, resolved, dismissed)
 * ?framework=ISO 27001 — filter by framework
 * ?source=control_assessment — filter by source
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const enhanced = searchParams.get('enhanced') === 'true'
    const debug = searchParams.get('debug') === 'true'

    if (enhanced) {
      return getEnhancedGaps(searchParams, debug)
    }

    // Original behavior: policy mapping gaps only
    const gaps = await getOrganizationalGaps()

    const byDomain: Record<string, typeof gaps> = {}
    for (const gap of gaps) {
      const domain = gap.suggested_policy_domain || 'unassigned'
      if (!byDomain[domain]) byDomain[domain] = []
      byDomain[domain].push(gap)
    }

    return NextResponse.json({
      data: {
        total_uncovered: gaps.length,
        by_domain: byDomain,
        gaps,
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

async function getEnhancedGaps(params: URLSearchParams, includeDebug: boolean) {
  const statusFilter = params.get('status')
  const frameworkFilter = params.get('framework')
  const sourceFilter = params.get('source')

  // Compute gaps on-the-fly from all available sources
  const { gaps: allGaps, remediation_items } = await computeGapsFromSources()

  // Apply filters
  let filtered = allGaps
  if (statusFilter) filtered = filtered.filter(g => g.status === statusFilter)
  if (frameworkFilter) filtered = filtered.filter(g => g.framework === frameworkFilter)
  if (sourceFilter) filtered = filtered.filter(g => g.source === sourceFilter)

  // Group gaps
  const byFramework: Record<string, any[]> = {}
  const bySeverity: Record<string, any[]> = {}
  const bySource: Record<string, number> = {}
  for (const gap of filtered) {
    const fw = gap.framework || 'Unknown'
    if (!byFramework[fw]) byFramework[fw] = []
    byFramework[fw].push(gap)

    const sev = gap.severity || 'medium'
    if (!bySeverity[sev]) bySeverity[sev] = []
    bySeverity[sev].push(gap)

    bySource[gap.source] = (bySource[gap.source] || 0) + 1
  }

  const response: any = {
    data: {
      total_gaps: filtered.length,
      gaps: filtered,
      by_framework: byFramework,
      by_severity: bySeverity,
      by_source: bySource,
      remediation_items,
    },
  }

  // Include diagnostic data when ?debug=true
  if (includeDebug) {
    response.data._debug = await collectDebugInfo()
  }

  return NextResponse.json(response)
}

async function collectDebugInfo() {
  const supabase = createAdminClient()

  // 1. All documents with policy_domain
  let policies: any[] = []
  const { data: withStatus, error: stErr }: any = await supabase
    .from('documents' as any)
    .select('id, title, policy_domain, status')
    .not('policy_domain', 'is', null)

  if (!stErr && withStatus) {
    policies = withStatus.map((p: any) => ({
      id: p.id,
      title: p.title,
      domain: p.policy_domain,
      status: p.status || '(null)',
    }))
  } else {
    const { data: noStatus }: any = await supabase
      .from('documents' as any)
      .select('id, title, policy_domain')
      .not('policy_domain', 'is', null)
    policies = (noStatus || []).map((p: any) => ({
      id: p.id,
      title: p.title,
      domain: p.policy_domain,
      status: '(column missing)',
    }))
  }

  // 2. All active mappings
  const { data: mappings }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('id, policy_id, requirement_id, mapping_method, relevance_score, is_active')
    .eq('is_active', true)

  const mappingsByPolicy: Record<string, number> = {}
  for (const m of mappings || []) {
    mappingsByPolicy[m.policy_id] = (mappingsByPolicy[m.policy_id] || 0) + 1
  }

  // 3. All requirements count
  const { count: reqCount }: any = await supabase
    .from('regulation_requirements' as any)
    .select('id', { count: 'exact', head: true })

  // 4. Regulation count
  const { data: regs }: any = await supabase
    .from('regulations' as any)
    .select('id, name')

  return {
    status_column_exists: !stErr,
    policies: policies,
    total_active_mappings: (mappings || []).length,
    mappings_per_policy: mappingsByPolicy,
    total_requirements: reqCount || 0,
    regulations: (regs || []).map((r: any) => ({ id: r.id, name: r.name })),
  }
}

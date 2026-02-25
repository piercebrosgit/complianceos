/**
 * Compliance Score Calculator
 *
 * Aggregates from compliance_assessments where is_current = TRUE.
 * Formula: ((compliant * 1.0 + partial * 0.5) / total) * 100
 * Snapshots to compliance_scores for time-series trending.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import type { DashboardData } from './types'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

interface RegulationScore {
  regulation_id: string
  regulation_name: string
  score: number
  total: number
  compliant: number
  partial: number
  non_compliant: number
  not_assessed: number
}

/**
 * Calculate compliance score from assessment counts.
 */
function calculateScore(compliant: number, partial: number, total: number): number {
  if (total === 0) return 0
  return ((compliant * 1.0 + partial * 0.5) / total) * 100
}

/**
 * Get current scores broken down by regulation.
 */
export async function getScoresByRegulation(): Promise<RegulationScore[]> {
  const supabase = createAdminClient()

  // Get all current assessments with their requirement → regulation chain
  const { data: assessments, error }: any = await supabase
    .from('mapping_compliance_assessments' as any)
    .select(`
      compliance_status,
      regulation_requirements!mapping_compliance_assessments_requirement_id_fkey(
        regulation_id,
        regulations!inner(id, name)
      )
    `)
    .eq('is_current', true)

  if (error || !assessments) return []

  // Group by regulation
  const regMap = new Map<string, { name: string; statuses: string[] }>()

  for (const a of assessments) {
    const req = a.regulation_requirements as any
    if (!req?.regulations) continue

    const regId = req.regulations.id
    const regName = req.regulations.name

    if (!regMap.has(regId)) {
      regMap.set(regId, { name: regName, statuses: [] })
    }
    regMap.get(regId)!.statuses.push(a.compliance_status)
  }

  const scores: RegulationScore[] = []
  for (const [regId, { name, statuses }] of regMap) {
    const compliant = statuses.filter(s => s === 'compliant').length
    const partial = statuses.filter(s => s === 'partial').length
    const nonCompliant = statuses.filter(s => s === 'non_compliant').length
    const total = compliant + partial + nonCompliant

    scores.push({
      regulation_id: regId,
      regulation_name: name,
      score: calculateScore(compliant, partial, total),
      total,
      compliant,
      partial,
      non_compliant: nonCompliant,
      not_assessed: statuses.filter(s => s === 'pending' || s === 'not_applicable').length,
    })
  }

  return scores.sort((a, b) => a.regulation_name.localeCompare(b.regulation_name))
}

/**
 * Get the overall compliance score across all regulations.
 */
export async function getOverallScore(): Promise<{
  score: number
  total: number
  compliant: number
  partial: number
  non_compliant: number
}> {
  const regScores = await getScoresByRegulation()

  const total = regScores.reduce((s, r) => s + r.total, 0)
  const compliant = regScores.reduce((s, r) => s + r.compliant, 0)
  const partial = regScores.reduce((s, r) => s + r.partial, 0)
  const nonCompliant = regScores.reduce((s, r) => s + r.non_compliant, 0)

  return {
    score: calculateScore(compliant, partial, total),
    total,
    compliant,
    partial,
    non_compliant: nonCompliant,
  }
}

/**
 * Snapshot current scores to compliance_scores for time-series trending.
 */
export async function snapshotScores(orgId: string = DEFAULT_ORG_ID): Promise<number> {
  const supabase = createAdminClient()
  const regScores = await getScoresByRegulation()
  const today = new Date().toISOString().split('T')[0]

  let inserted = 0

  // Overall score snapshot (regulation_id = null)
  const overall = await getOverallScore()
  await supabase.from('compliance_scores' as any).upsert(
    {
      org_id: orgId,
      regulation_id: null,
      score: overall.score,
      total_requirements: overall.total,
      compliant_count: overall.compliant,
      partial_count: overall.partial,
      non_compliant_count: overall.non_compliant,
      not_assessed_count: 0,
      snapshot_date: today,
    },
    { onConflict: 'org_id,regulation_id,snapshot_date', ignoreDuplicates: false }
  )
  inserted++

  // Per-regulation snapshots
  for (const reg of regScores) {
    await supabase.from('compliance_scores' as any).upsert(
      {
        org_id: orgId,
        regulation_id: reg.regulation_id,
        score: reg.score,
        total_requirements: reg.total,
        compliant_count: reg.compliant,
        partial_count: reg.partial,
        non_compliant_count: reg.non_compliant,
        not_assessed_count: reg.not_assessed,
        snapshot_date: today,
      },
      { onConflict: 'org_id,regulation_id,snapshot_date', ignoreDuplicates: false }
    )
    inserted++
  }

  return inserted
}

/**
 * Get score history for trending charts.
 */
export async function getScoreHistory(params?: {
  regulationId?: string
  days?: number
  orgId?: string
}): Promise<Array<{ date: string; score: number }>> {
  const supabase = createAdminClient()
  const orgId = params?.orgId || DEFAULT_ORG_ID
  const days = params?.days || 90

  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)

  let query: any = supabase
    .from('compliance_scores' as any)
    .select('snapshot_date, score')
    .eq('org_id', orgId)
    .gte('snapshot_date', cutoff.toISOString().split('T')[0])
    .order('snapshot_date', { ascending: true })

  if (params?.regulationId) {
    query = query.eq('regulation_id', params.regulationId)
  } else {
    query = query.is('regulation_id', null)
  }

  const { data, error }: any = await query

  if (error || !data) return []

  return data.map((d: any) => ({ date: d.snapshot_date, score: d.score }))
}

/**
 * Get full dashboard data.
 */
export async function getDashboardData(orgId: string = DEFAULT_ORG_ID): Promise<DashboardData> {
  const supabase = createAdminClient()

  const [overall, regScores, history] = await Promise.all([
    getOverallScore(),
    getScoresByRegulation(),
    getScoreHistory({ orgId }),
  ])

  // Get recent alerts
  const { data: alerts }: any = await supabase
    .from('compliance_alerts' as any)
    .select('id, title, severity, created_at')
    .eq('org_id', orgId)
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(10)

  // Count pending assessments
  const { count: pendingCount }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)

  return {
    overall_score: overall.score,
    regulation_scores: regScores,
    recent_alerts: alerts || [],
    pending_assessments: pendingCount || 0,
    score_history: history,
  }
}

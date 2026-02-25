/**
 * Tiered LLM Compliance Engine
 *
 * Three-tier assessment pipeline:
 *   T1 (Screen): Flash Lite — titles only, RELEVANT/NOT_RELEVANT/UNCERTAIN
 *   T2 (Analysis): Flash — full texts, structured compliance determination
 *   T3 (Review): Flash — full texts + T2 assessment, final determination
 *
 * Core principle: LLM as reasoning engine, not data store.
 * Every determination is grounded in actual regulatory text.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { generateContent } from '@/lib/grc/ai/models'
import { retryWithBackoff } from '@/lib/grc/ai/retry-handler'
import type {
  ComplianceStatus,
  Gap,
  Recommendation,
  ScreeningResult,
  AnalysisResult,
  AssessmentTier,
} from './types'

/**
 * Assemble full document content from document_sections + section_versions.
 * UX-UI stores content across sections rather than in a single content_html field.
 * Uses active_version_id to fetch the accepted version of each section.
 */
async function getDocumentContent(documentId: string): Promise<string> {
  const supabase = createAdminClient()

  const { data: sections }: any = await supabase
    .from('document_sections' as any)
    .select('id, title, depth, order_index, active_version_id')
    .eq('document_id', documentId)
    .order('order_index', { ascending: true })

  if (!sections || sections.length === 0) return ''

  // Batch-fetch active version content
  const activeVersionIds = sections
    .map((s: any) => s.active_version_id)
    .filter(Boolean) as string[]

  const contentMap = new Map<string, string>()
  if (activeVersionIds.length > 0) {
    const { data: versions }: any = await supabase
      .from('section_versions' as any)
      .select('id, content')
      .in('id', activeVersionIds)

    for (const v of versions || []) {
      contentMap.set(v.id, v.content || '')
    }
  }

  const contentParts: string[] = []
  for (const section of sections) {
    const content = section.active_version_id
      ? (contentMap.get(section.active_version_id) || '')
      : ''
    const prefix = '#'.repeat(Math.min(section.depth + 1, 6))
    contentParts.push(`${prefix} ${section.title}\n\n${content}`)
  }

  return contentParts.join('\n\n')
}

// ─── Prompts ──────────────────────────────────────────────────────────────────

function screeningPrompt(requirementTitle: string, policyTitle: string, policyDomain: string): string {
  return `You are a compliance screening tool. Determine if this regulation requirement is potentially relevant to the given policy.

REQUIREMENT: "${requirementTitle}"
POLICY: "${policyTitle}" (Domain: ${policyDomain})

Respond with EXACTLY one word: RELEVANT, NOT_RELEVANT, or UNCERTAIN.
Do not explain. Just one word.`
}

function analysisPrompt(
  requirementTitle: string,
  requirementText: string,
  policyTitle: string,
  policyContent: string
): string {
  return `You are a compliance analyst. Compare this regulatory requirement against the organization's policy and determine compliance status.

## REGULATORY REQUIREMENT
Title: ${requirementTitle}
Full Text: ${requirementText}

## ORGANIZATION POLICY
Title: ${policyTitle}
Content:
${policyContent}

## INSTRUCTIONS
Analyze whether the policy adequately addresses the requirement. Respond ONLY with valid JSON (no markdown, no code fences):

{
  "compliance_status": "compliant" | "partial" | "non_compliant" | "not_applicable",
  "confidence": 0.0-1.0,
  "gaps": [
    {
      "id": "gap_1",
      "title": "short title",
      "description": "what is missing or inadequate",
      "severity": "high" | "medium" | "low",
      "requirement_reference": "which part of the requirement is not met"
    }
  ],
  "recommendations": [
    {
      "id": "rec_1",
      "title": "short title",
      "description": "what should be done to close the gap",
      "priority": "high" | "medium" | "low",
      "effort": "high" | "medium" | "low"
    }
  ],
  "reasoning": "brief explanation of the determination"
}`
}

function reviewPrompt(
  requirementTitle: string,
  requirementText: string,
  policyTitle: string,
  policyContent: string,
  priorAssessment: string
): string {
  return `You are a senior compliance reviewer. A junior analyst assessed this policy against a regulatory requirement. Review and finalize the determination.

## REGULATORY REQUIREMENT
Title: ${requirementTitle}
Full Text: ${requirementText}

## ORGANIZATION POLICY
Title: ${policyTitle}
Content:
${policyContent}

## PRIOR ANALYST ASSESSMENT
${priorAssessment}

## INSTRUCTIONS
Review the analyst's work. Correct any errors. Provide your final determination. Respond ONLY with valid JSON (no markdown, no code fences):

{
  "compliance_status": "compliant" | "partial" | "non_compliant" | "not_applicable",
  "confidence": 0.0-1.0,
  "gaps": [...],
  "recommendations": [...],
  "reasoning": "your final reasoning including any corrections to the prior assessment"
}`
}

// ─── JSON Parsing ─────────────────────────────────────────────────────────────

function parseJsonResponse<T>(raw: string): T {
  // Strip markdown code fences if present
  let cleaned = raw.trim()
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '')
  }
  return JSON.parse(cleaned)
}

// ─── Tier Execution ───────────────────────────────────────────────────────────

async function runScreening(
  requirementTitle: string,
  policyTitle: string,
  policyDomain: string
): Promise<{ result: ScreeningResult; prompt: string; raw: string }> {
  const prompt = screeningPrompt(requirementTitle, policyTitle, policyDomain)

  const raw = await retryWithBackoff(() =>
    generateContent('compliance_screen', prompt)
  )

  const word = raw.trim().toUpperCase()
  let relevance: ScreeningResult['relevance'] = 'UNCERTAIN'
  if (word.includes('NOT_RELEVANT') || word.includes('NOT RELEVANT')) {
    relevance = 'NOT_RELEVANT'
  } else if (word.includes('RELEVANT')) {
    relevance = 'RELEVANT'
  }

  return { result: { relevance }, prompt, raw }
}

async function runAnalysis(
  requirementTitle: string,
  requirementText: string,
  policyTitle: string,
  policyContent: string
): Promise<{ result: AnalysisResult; prompt: string; raw: string }> {
  // Truncate policy content to limit context size
  const truncated = policyContent.length > 8000
    ? policyContent.slice(0, 8000) + '\n... [truncated]'
    : policyContent

  const prompt = analysisPrompt(requirementTitle, requirementText, policyTitle, truncated)

  const raw = await retryWithBackoff(() =>
    generateContent('compliance_analysis', prompt)
  )

  const result = parseJsonResponse<AnalysisResult>(raw)
  return { result, prompt, raw }
}

async function runReview(
  requirementTitle: string,
  requirementText: string,
  policyTitle: string,
  policyContent: string,
  priorAssessment: AnalysisResult
): Promise<{ result: AnalysisResult; prompt: string; raw: string }> {
  const truncated = policyContent.length > 8000
    ? policyContent.slice(0, 8000) + '\n... [truncated]'
    : policyContent

  const prompt = reviewPrompt(
    requirementTitle,
    requirementText,
    policyTitle,
    truncated,
    JSON.stringify(priorAssessment, null, 2)
  )

  const raw = await retryWithBackoff(() =>
    generateContent('compliance_review', prompt)
  )

  const result = parseJsonResponse<AnalysisResult>(raw)
  return { result, prompt, raw }
}

// ─── Assessment Storage ───────────────────────────────────────────────────────

async function storeAssessment(params: {
  mappingId: string
  policyId: string
  requirementId: string
  tier: AssessmentTier
  status: ComplianceStatus
  confidence: number | null
  gaps: Gap[]
  recommendations: Recommendation[]
  reasoning: string | null
  policyVersion: number
  requirementVersion: number
  promptUsed: string
  rawResponse: string
}): Promise<string> {
  const supabase = createAdminClient()

  // Mark previous assessments as not current
  await supabase
    .from('mapping_compliance_assessments' as any)
    .update({ is_current: false })
    .eq('mapping_id', params.mappingId)
    .eq('is_current', true)

  const { data, error }: any = await supabase
    .from('mapping_compliance_assessments' as any)
    .insert({
      mapping_id: params.mappingId,
      policy_id: params.policyId,
      requirement_id: params.requirementId,
      tier: params.tier,
      compliance_status: params.status,
      confidence: params.confidence,
      gaps: params.gaps,
      recommendations: params.recommendations,
      reasoning: params.reasoning,
      policy_version: params.policyVersion,
      requirement_version: params.requirementVersion,
      prompt_used: params.promptUsed,
      raw_response: params.rawResponse,
      is_current: true,
      assessed_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (error) throw new Error(`Failed to store assessment: ${error.message}`)
  return data.id
}

// ─── Cache Check ──────────────────────────────────────────────────────────────

async function isCacheValid(
  mappingId: string,
  policyVersion: number,
  requirementVersion: number
): Promise<boolean> {
  const supabase = createAdminClient()

  const { data }: any = await supabase
    .from('mapping_compliance_assessments' as any)
    .select('id, policy_version, requirement_version')
    .eq('mapping_id', mappingId)
    .eq('is_current', true)
    .maybeSingle()

  if (!data) return false

  return data.policy_version === policyVersion && data.requirement_version === requirementVersion
}

// ─── Main Engine ──────────────────────────────────────────────────────────────

export interface AssessmentInput {
  mapping_id: string
  policy_id: string
  requirement_id: string
  force?: boolean
}

export interface AssessmentOutput {
  assessment_id: string
  compliance_status: ComplianceStatus
  tier_reached: AssessmentTier
  confidence: number | null
  gaps: Gap[]
  recommendations: Recommendation[]
  cached: boolean
}

/**
 * Run the tiered compliance assessment for a single mapping.
 */
export async function assessMapping(input: AssessmentInput): Promise<AssessmentOutput> {
  const supabase = createAdminClient()

  // Fetch policy
  const { data: policy }: any = await supabase
    .from('documents' as any)
    .select('id, title, policy_domain, version_number')
    .eq('id', input.policy_id)
    .single()

  if (!policy) throw new Error(`Policy not found: ${input.policy_id}`)

  // Fetch requirement
  const { data: requirement }: any = await supabase
    .from('regulation_requirements' as any)
    .select('id, control_id, title, description, full_text, version')
    .eq('id', input.requirement_id)
    .single()

  if (!requirement) throw new Error(`Requirement not found: ${input.requirement_id}`)

  // Check cache
  if (!input.force) {
    const cached = await isCacheValid(input.mapping_id, policy.version_number || 1, requirement.version || 1)
    if (cached) {
      const { data: existing }: any = await supabase
        .from('mapping_compliance_assessments' as any)
        .select('*')
        .eq('mapping_id', input.mapping_id)
        .eq('is_current', true)
        .single()

      if (existing) {
        return {
          assessment_id: existing.id,
          compliance_status: existing.compliance_status as ComplianceStatus,
          tier_reached: existing.tier as AssessmentTier,
          confidence: existing.confidence,
          gaps: existing.gaps || [],
          recommendations: existing.recommendations || [],
          cached: true,
        }
      }
    }
  }

  const policyVersion = policy.version_number || 1
  const requirementVersion = requirement.version || 1

  // ── T1: Screening ──────────────────────────────────────────────────────────
  const screening = await runScreening(
    requirement.title,
    policy.title,
    policy.policy_domain || 'general'
  )

  if (screening.result.relevance === 'NOT_RELEVANT') {
    const assessmentId = await storeAssessment({
      mappingId: input.mapping_id,
      policyId: input.policy_id,
      requirementId: input.requirement_id,
      tier: 1,
      status: 'not_applicable',
      confidence: 0.9,
      gaps: [],
      recommendations: [],
      reasoning: 'T1 screening determined requirement is not relevant to this policy.',
      policyVersion,
      requirementVersion,
      promptUsed: screening.prompt,
      rawResponse: screening.raw,
    })

    return {
      assessment_id: assessmentId,
      compliance_status: 'not_applicable',
      tier_reached: 1,
      confidence: 0.9,
      gaps: [],
      recommendations: [],
      cached: false,
    }
  }

  // ── T2: Analysis ───────────────────────────────────────────────────────────
  const reqText = requirement.full_text || requirement.description || requirement.title
  const policyContent = await getDocumentContent(input.policy_id)

  const analysis = await runAnalysis(
    requirement.title,
    reqText,
    policy.title,
    policyContent
  )

  // If confidence is high enough, store T2 result as final
  if (analysis.result.confidence >= 0.7) {
    const assessmentId = await storeAssessment({
      mappingId: input.mapping_id,
      policyId: input.policy_id,
      requirementId: input.requirement_id,
      tier: 2,
      status: analysis.result.compliance_status,
      confidence: analysis.result.confidence,
      gaps: analysis.result.gaps || [],
      recommendations: analysis.result.recommendations || [],
      reasoning: analysis.result.reasoning,
      policyVersion,
      requirementVersion,
      promptUsed: analysis.prompt,
      rawResponse: analysis.raw,
    })

    return {
      assessment_id: assessmentId,
      compliance_status: analysis.result.compliance_status,
      tier_reached: 2,
      confidence: analysis.result.confidence,
      gaps: analysis.result.gaps || [],
      recommendations: analysis.result.recommendations || [],
      cached: false,
    }
  }

  // ── T3: Deep Review ────────────────────────────────────────────────────────
  const review = await runReview(
    requirement.title,
    reqText,
    policy.title,
    policyContent,
    analysis.result
  )

  const assessmentId = await storeAssessment({
    mappingId: input.mapping_id,
    policyId: input.policy_id,
    requirementId: input.requirement_id,
    tier: 3,
    status: review.result.compliance_status,
    confidence: review.result.confidence,
    gaps: review.result.gaps || [],
    recommendations: review.result.recommendations || [],
    reasoning: review.result.reasoning,
    policyVersion,
    requirementVersion,
    promptUsed: review.prompt,
    rawResponse: review.raw,
  })

  return {
    assessment_id: assessmentId,
    compliance_status: review.result.compliance_status,
    tier_reached: 3,
    confidence: review.result.confidence,
    gaps: review.result.gaps || [],
    recommendations: review.result.recommendations || [],
    cached: false,
  }
}

/**
 * Assess all active mappings for a given policy.
 */
export async function assessPolicy(policyId: string, force = false): Promise<AssessmentOutput[]> {
  const supabase = createAdminClient()

  const { data: mappings, error }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('id, policy_id, requirement_id')
    .eq('policy_id', policyId)
    .eq('is_active', true)

  if (error || !mappings) {
    throw new Error(`Failed to fetch mappings: ${error?.message}`)
  }

  const results: AssessmentOutput[] = []

  for (const mapping of mappings) {
    try {
      const result = await assessMapping({
        mapping_id: mapping.id,
        policy_id: mapping.policy_id,
        requirement_id: mapping.requirement_id,
        force,
      })
      results.push(result)
    } catch (err: any) {
      console.error(`Assessment failed for mapping ${mapping.id}:`, err.message)
    }
  }

  return results
}

/**
 * Assess all active mappings across all policies.
 */
export async function assessAll(force = false): Promise<{
  total_assessed: number
  results: AssessmentOutput[]
}> {
  const supabase = createAdminClient()

  const { data: mappings, error }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('id, policy_id, requirement_id')
    .eq('is_active', true)

  if (error || !mappings) {
    throw new Error(`Failed to fetch mappings: ${error?.message}`)
  }

  const results: AssessmentOutput[] = []

  for (const mapping of mappings) {
    try {
      const result = await assessMapping({
        mapping_id: mapping.id,
        policy_id: mapping.policy_id,
        requirement_id: mapping.requirement_id,
        force,
      })
      results.push(result)
    } catch (err: any) {
      console.error(`Assessment failed for mapping ${mapping.id}:`, err.message)
    }
  }

  return { total_assessed: results.length, results }
}

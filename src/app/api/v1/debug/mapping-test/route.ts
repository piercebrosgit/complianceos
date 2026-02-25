import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates'
import { suggestPolicyDomain, mapPolicyToRequirements, mapAllPolicies } from '@/lib/grc/compliance/policy-mapper'

/**
 * GET /api/v1/debug/mapping-test
 *
 * Tests why mapPolicyToRequirements() creates 0 candidates for current policies.
 */
export async function GET() {
  const supabase = createAdminClient()
  const results: any = {}

  // 1. Fetch the privacy policy
  const { data: privacyPolicy, error: ppErr }: any = await supabase
    .from('documents' as any)
    .select('id, title, policy_domain, status')
    .eq('policy_domain', 'privacy')
    .single()

  results.privacy_policy = privacyPolicy || { error: ppErr?.message }

  // 2. Find matching template
  const template = POLICY_TEMPLATES.find(t => t.domain === 'privacy')
  results.template_found = !!template
  results.template_frameworks = template?.relevant_frameworks || []
  results.template_sections = template?.sections.map(s => s.title) || []

  // 3. Fetch requirements with join (same logic as mapPolicyToRequirements)
  const trySelects = [
    'id, control_id, title, topics, regulation_id, regulations!inner(name, topics)',
    'id, control_id, title, topics, regulation_id, regulations!inner(name)',
  ]

  let requirements: any[] | null = null
  let reqErrors: string[] = []

  for (const sel of trySelects) {
    const result: any = await supabase
      .from('regulation_requirements' as any)
      .select(sel)
    if (!result.error) {
      requirements = result.data
      break
    }
    reqErrors.push(`Select "${sel}": ${result.error.message}`)
  }

  results.requirement_fetch = {
    success: !!requirements,
    count: requirements?.length || 0,
    errors: reqErrors,
    sample: requirements?.slice(0, 3).map((r: any) => ({
      id: r.id,
      control_id: r.control_id,
      title: r.title,
      topics: r.topics,
      regulation_id: r.regulation_id,
      regulation_name: (r.regulations as any)?.name,
    })),
  }

  // 4. Fetch regulations for framework matching
  let regulations: any[] | null = null
  let regErrors: string[] = []
  for (const sel of ['id, name, topics, affected_domains', 'id, name, affected_domains', 'id, name']) {
    const r: any = await supabase.from('regulations' as any).select(sel)
    if (!r.error) { regulations = r.data; break }
    regErrors.push(`Select "${sel}": ${r.error.message}`)
  }

  results.regulation_fetch = {
    success: !!regulations,
    count: regulations?.length || 0,
    errors: regErrors,
    sample: regulations?.slice(0, 3).map((r: any) => ({
      id: r.id,
      name: r.name,
      topics: r.topics || r.affected_domains || null,
    })),
  }

  // 5. Test suggestPolicyDomain on sample requirements
  if (requirements && requirements.length > 0) {
    const domainTests = requirements.slice(0, 20).map((r: any) => ({
      control_id: r.control_id,
      title: r.title,
      suggested_domain: suggestPolicyDomain(r.control_id, r.title),
      regulation: (r.regulations as any)?.name,
      topics: r.topics,
    }))
    results.domain_suggestions = domainTests
  }

  // 6. Test framework matching for privacy policy
  if (template && regulations) {
    const FRAMEWORK_TO_REGULATION: Record<string, string[]> = {
      iso27001: ['ISO 27001'], soc2: ['SOC 2'], pci_dss: ['PCI DSS'],
      gdpr: ['GDPR'], hipaa: ['HIPAA'], pipeda: ['PIPEDA'],
      nist_csf: ['NIST CSF 2.0'], nist_800_53: ['NIST 800-53'],
    }

    const regNameToId = new Map<string, string>()
    for (const reg of regulations) {
      regNameToId.set(reg.name, reg.id)
    }

    const frameworkRegIds = new Set<string>()
    const frameworkMatches: any[] = []
    for (const fw of template.relevant_frameworks) {
      const regNames = FRAMEWORK_TO_REGULATION[fw] || []
      for (const name of regNames) {
        const id = regNameToId.get(name)
        if (id) {
          frameworkRegIds.add(id)
          frameworkMatches.push({ framework: fw, regulation_name: name, regulation_id: id })
        } else {
          frameworkMatches.push({ framework: fw, regulation_name: name, regulation_id: 'NOT FOUND' })
        }
      }
    }
    results.framework_matching = {
      policy_frameworks: template.relevant_frameworks,
      matches: frameworkMatches,
      matched_regulation_ids: Array.from(frameworkRegIds),
    }
  }

  // 7. Count how many requirements would match privacy policy
  if (requirements && template) {
    const policyKeywords = new Set<string>()
    policyKeywords.add('privacy')

    for (const section of template.sections) {
      const terms = section.title.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/)
      for (const term of terms) {
        if (term.length > 3) policyKeywords.add(term)
      }
      for (let i = 0; i < terms.length - 1; i++) {
        if (terms[i].length > 2 && terms[i + 1].length > 2) {
          policyKeywords.add(`${terms[i]}_${terms[i + 1]}`)
        }
      }
    }

    results.policy_keywords = Array.from(policyKeywords).sort()

    let domainMatchCount = 0
    let topicMatchCount = 0
    let frameworkMatchCount = 0

    for (const req of requirements) {
      const suggested = suggestPolicyDomain(req.control_id, req.title)
      if (suggested === 'privacy') domainMatchCount++

      const reqTopics = req.topics || []
      const topicOverlap = reqTopics.some((t: string) => {
        if (policyKeywords.has(t)) return true
        const words = t.split('_')
        if (words.length > 1) {
          return words.some((w: string) => w.length > 3 && policyKeywords.has(w))
        }
        return false
      })
      if (topicOverlap) topicMatchCount++
    }

    results.match_counts = {
      total_requirements: requirements.length,
      domain_match_privacy: domainMatchCount,
      topic_intersection: topicMatchCount,
    }
  }

  // 8. Try a raw insert to test what error occurs
  if (privacyPolicy && requirements && requirements.length > 0) {
    const testReqId = requirements[0].id
    // First delete any existing test mapping
    await supabase
      .from('policy_regulation_mappings' as any)
      .delete()
      .eq('policy_id', privacyPolicy.id)
      .eq('requirement_id', testReqId)

    const { data: insertData, error: insertErr }: any = await supabase
      .from('policy_regulation_mappings' as any)
      .insert({
        policy_id: privacyPolicy.id,
        requirement_id: testReqId,
        mapping_method: 'domain_match',
        relevance_score: 0.6,
        is_active: true,
      })
      .select()

    results.raw_insert_test = {
      policy_id: privacyPolicy.id,
      requirement_id: testReqId,
      success: !insertErr,
      data: insertData,
      error: insertErr ? { message: insertErr.message, code: insertErr.code, details: insertErr.details, hint: insertErr.hint } : null,
    }

    // Clean up test
    if (!insertErr) {
      await supabase
        .from('policy_regulation_mappings' as any)
        .delete()
        .eq('policy_id', privacyPolicy.id)
        .eq('requirement_id', testReqId)
    }
  }

  // 9. Actually run mapPolicyToRequirements for the privacy policy
  if (privacyPolicy) {
    try {
      const mapResult = await mapPolicyToRequirements(privacyPolicy.id)
      results.map_result = mapResult
    } catch (mapErr: any) {
      results.map_result = { error: mapErr?.message || String(mapErr) }
    }
  }

  // 9. Check mappings AFTER running
  const { data: afterMappings }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('id, policy_id, requirement_id, mapping_method, relevance_score, is_active')
    .eq('is_active', true)

  const afterByPolicy: Record<string, number> = {}
  for (const m of afterMappings || []) {
    afterByPolicy[m.policy_id] = (afterByPolicy[m.policy_id] || 0) + 1
  }
  results.after_mappings = {
    total_active: (afterMappings || []).length,
    per_policy: afterByPolicy,
    privacy_policy_count: afterByPolicy[privacyPolicy?.id] || 0,
  }

  return NextResponse.json({ data: results })
}

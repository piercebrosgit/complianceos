/**
 * Policy-Regulation Mapper (Cost-Saving Pre-Filter)
 *
 * Rules engine that creates policy_regulation_mappings without any LLM calls.
 * Only pairs that pass this filter go to the LLM engine, cutting ~60-70% of unnecessary calls.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { POLICY_TEMPLATES, type PolicyTemplate } from '@/lib/grc/config/policy-templates'
import type { MappingMethod } from './types'

/**
 * Maps framework names from policy templates to regulation names in the DB.
 * e.g. 'iso27001' in relevant_frameworks → 'ISO 27001' regulation name
 */
const FRAMEWORK_TO_REGULATION: Record<string, string[]> = {
  iso27001: ['ISO 27001'],
  soc2: ['SOC 2'],
  pci_dss: ['PCI DSS'],
  gdpr: ['GDPR'],
  hipaa: ['HIPAA'],
  pipeda: ['PIPEDA'],
  nist_csf: ['NIST CSF 2.0'],
  nist_800_53: ['NIST 800-53'],
  sox: ['SOX'],
  glba: ['GLBA'],
  ferpa: ['FERPA'],
  coppa: ['COPPA'],
  fisma: ['FISMA'],
  ccpa: ['CCPA/CPRA'],
  nis2: ['NIS2 Directive'],
  dora: ['DORA'],
}

const RELEVANCE_THRESHOLD = 0.3

interface MappingCandidate {
  policy_id: string
  requirement_id: string
  methods: MappingMethod[]
  score: number
}

/**
 * Find the best-matching policy template for a document based on its policy_domain.
 */
function findTemplateForPolicy(policyDomain: string | null): PolicyTemplate | undefined {
  if (!policyDomain) return undefined
  return POLICY_TEMPLATES.find(t => t.domain === policyDomain)
}

/**
 * Calculate relevance score from matching methods.
 */
function calculateRelevanceScore(methods: MappingMethod[]): number {
  let score = 0
  if (methods.includes('framework_match')) score += 0.5
  if (methods.includes('topic_intersection')) score += 0.3
  if (methods.includes('control_id_match')) score += 0.4
  if (methods.includes('domain_match')) score += 0.6
  if (methods.includes('manual')) score += 0.8
  return Math.min(1.0, score)
}

/**
 * Generate mappings for a single policy against all requirements.
 */
export async function mapPolicyToRequirements(policyId: string): Promise<{
  created: number
  updated: number
  skipped: number
}> {
  const supabase = createAdminClient()

  // Fetch the policy
  // Note: documents table has no 'tags' or 'version_number' columns
  const { data: policy, error: policyErr }: any = await supabase
    .from('documents' as any)
    .select('id, title, policy_domain')
    .eq('id', policyId)
    .single()

  if (policyErr || !policy) {
    throw new Error(`Policy not found: ${policyId}`)
  }

  const template = findTemplateForPolicy(policy.policy_domain)

  // Fetch all requirements with their regulation info.
  // Try with regulations.topics first; fall back to just name if the column doesn't exist
  // (original migration uses 'affected_domains', import route uses 'topics').
  let requirements: any[] | null = null
  let reqErr: any = null
  const trySelects = [
    'id, control_id, title, topics, regulation_id, regulations!inner(name, topics)',
    'id, control_id, title, topics, regulation_id, regulations!inner(name)',
  ]
  for (const sel of trySelects) {
    const result: any = await supabase
      .from('regulation_requirements' as any)
      .select(sel)
    if (!result.error) {
      requirements = result.data
      break
    }
    reqErr = result.error
  }

  if (!requirements) {
    throw new Error(`Failed to fetch requirements: ${reqErr?.message}`)
  }

  // Fetch all regulations for framework matching + regulation-level topics.
  // Try with both 'topics' and 'affected_domains' columns.
  let regulations: any[] | null = null
  for (const sel of ['id, name, topics, affected_domains', 'id, name, affected_domains', 'id, name']) {
    const r: any = await supabase.from('regulations' as any).select(sel)
    if (!r.error) { regulations = r.data; break }
  }

  const regNameToId = new Map<string, string>()
  const regIdToName = new Map<string, string>()
  const regIdToTopics = new Map<string, string[]>()
  for (const reg of regulations || []) {
    regNameToId.set(reg.name, reg.id)
    regIdToName.set(reg.id, reg.name)
    // Handle both column names: 'topics' (from import) or 'affected_domains' (from migration)
    regIdToTopics.set(reg.id, reg.topics || reg.affected_domains || [])
  }

  // Determine which regulation IDs are relevant via framework matching
  const frameworkRegIds = new Set<string>()
  if (template) {
    for (const fw of template.relevant_frameworks) {
      const regNames = FRAMEWORK_TO_REGULATION[fw] || []
      for (const name of regNames) {
        const id = regNameToId.get(name)
        if (id) frameworkRegIds.add(id)
      }
    }
  }

  // Build a set of all iso_references from all policy templates so we can
  // identify requirements that "belong" to another policy's control domain.
  const allIsoRefs = POLICY_TEMPLATES
    .map(t => t.iso_reference)
    .filter(r => r && r !== '\u2014')

  const hasIsoRef = template?.iso_reference && template.iso_reference !== '\u2014'

  // Evaluate each requirement
  const candidates: MappingCandidate[] = []

  // Pre-build policy keywords once (not per-requirement)
  const policyKeywords = new Set<string>()
  if (policy.policy_domain) policyKeywords.add(policy.policy_domain)

  if (template) {
    for (const section of template.sections) {
      const terms = section.title.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/)
      for (const term of terms) {
        if (term.length > 3) policyKeywords.add(term)
      }
      // Also generate compound keywords from adjacent words (e.g. "Data Protection" → "data_protection")
      for (let i = 0; i < terms.length - 1; i++) {
        if (terms[i].length > 2 && terms[i + 1].length > 2) {
          policyKeywords.add(`${terms[i]}_${terms[i + 1]}`)
        }
      }
    }
  }

  for (const req of requirements) {
    const methods: MappingMethod[] = []

    // 1. Domain match — if suggestPolicyDomain() maps this requirement to this policy's domain,
    //    it's a strong signal that this policy should cover it. This catches requirements whose
    //    titles contain domain-relevant keywords (e.g. "privacy", "consent", "data subject").
    if (policy.policy_domain) {
      const suggestedDomain = suggestPolicyDomain(req.control_id, req.title)
      if (suggestedDomain === policy.policy_domain) {
        methods.push('domain_match')
      }
    }

    // 2. Control ID match (most precise — template iso_reference → requirement control_id)
    if (hasIsoRef && req.control_id.startsWith(template!.iso_reference)) {
      methods.push('control_id_match')
    }

    // 3. Framework match — scoped to prevent cross-domain noise.
    let hasWeakFrameworkMatch = false
    if (frameworkRegIds.has(req.regulation_id)) {
      const regName = regIdToName.get(req.regulation_id) || ''
      const isIsoRequirement = regName.includes('ISO 27001')

      if (isIsoRequirement && hasIsoRef) {
        if (req.control_id.startsWith(template!.iso_reference)) {
          methods.push('framework_match')
        }
      } else if (!isIsoRequirement) {
        hasWeakFrameworkMatch = true
      }
    }

    // 4. Topic intersection — check requirement topics against policy keywords.
    //    Also split compound topics (e.g. "data_protection" → check "data", "protection")
    //    because requirement topics use snake_case compounds while keywords are individual words.
    const reqTopics = req.topics || []
    const topicOverlap = reqTopics.some((t: string) => {
      if (policyKeywords.has(t)) return true
      const words = t.split('_')
      if (words.length > 1) {
        return words.some(w => w.length > 3 && policyKeywords.has(w))
      }
      return false
    })
    if (topicOverlap) {
      methods.push('topic_intersection')
    }

    // 5. Regulation-level topic match — if this requirement belongs to a regulation
    //    whose own topics align with the policy domain (e.g. GDPR topics include "privacy"),
    //    AND it's from one of this policy's relevant frameworks, count as topic match.
    //    This ensures ALL articles of a domain-specific regulation are covered.
    if (!methods.includes('topic_intersection') && hasWeakFrameworkMatch) {
      const regTopics: string[] = regIdToTopics.get(req.regulation_id) || []
      const regTopicOverlap = regTopics.some((t: string) => {
        if (policyKeywords.has(t)) return true
        const words = t.split('_')
        if (words.length > 1) {
          return words.some(w => w.length > 3 && policyKeywords.has(w))
        }
        return false
      })
      if (regTopicOverlap) {
        methods.push('topic_intersection')
      }
    }

    // If weak framework match + topic/domain overlap, promote to full framework_match
    if (hasWeakFrameworkMatch && (methods.includes('topic_intersection') || methods.includes('domain_match'))) {
      methods.push('framework_match')
    }

    if (methods.length === 0) continue

    const score = calculateRelevanceScore(methods)
    if (score < RELEVANCE_THRESHOLD) continue

    candidates.push({
      policy_id: policyId,
      requirement_id: req.id,
      methods,
      score,
    })
  }

  console.log(`[mapPolicyToRequirements] Policy "${policy.title}" (domain=${policy.policy_domain}): ${candidates.length} candidates from ${requirements.length} requirements`)

  // Deactivate existing mappings for this policy that are no longer relevant.
  // Skip AI-created and manual mappings — those were explicitly set and should
  // not be removed by the automated rules engine.
  const candidateReqIds = new Set(candidates.map(c => c.requirement_id))
  const { data: existingMappings }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('id, requirement_id, mapping_method')
    .eq('policy_id', policyId)
    .eq('is_active', true)

  const PROTECTED_METHODS = new Set(['ai_content_match', 'manual'])
  let deactivated = 0
  for (const mapping of existingMappings || []) {
    if (!candidateReqIds.has(mapping.requirement_id) && !PROTECTED_METHODS.has(mapping.mapping_method)) {
      await supabase
        .from('policy_regulation_mappings' as any)
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', mapping.id)
      deactivated++
    }
  }

  // Upsert mappings
  let created = 0
  let updated = 0
  let skipped = 0

  for (const candidate of candidates) {
    const primaryMethod = candidate.methods[0]

    const { data: existing }: any = await supabase
      .from('policy_regulation_mappings' as any)
      .select('id')
      .eq('policy_id', candidate.policy_id)
      .eq('requirement_id', candidate.requirement_id)
      .maybeSingle()

    if (existing) {
      const { error }: any = await supabase
        .from('policy_regulation_mappings' as any)
        .update({
          mapping_method: primaryMethod,
          relevance_score: candidate.score,
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)

      if (!error) updated++
      else {
        if (skipped === 0) console.error(`[mapPolicyToRequirements] Update error:`, error.message, error.code, error.details)
        skipped++
      }
    } else {
      const { error }: any = await supabase
        .from('policy_regulation_mappings' as any)
        .insert({
          policy_id: candidate.policy_id,
          requirement_id: candidate.requirement_id,
          mapping_method: primaryMethod,
          relevance_score: candidate.score,
          is_active: true,
        })

      if (!error) created++
      else {
        if (skipped === 0) console.error(`[mapPolicyToRequirements] Insert error:`, error.message, error.code, error.details)
        skipped++
      }
    }
  }

  return { created, updated, skipped }
}

/**
 * Generate mappings for all active policies.
 */
export async function mapAllPolicies(): Promise<{
  policies_processed: number
  total_created: number
  total_updated: number
  total_skipped: number
}> {
  const supabase = createAdminClient()

  // Find policy documents: any document with a policy_domain set.
  // We map ALL non-retired policies (including drafts) so that mappings exist
  // when the policy is later activated — this is what makes gaps decrease.
  // Try with status filter first; fall back to all docs if status column missing.
  let policies: Array<{ id: string; org_id?: string; title?: string; policy_domain?: string; status?: string }> = []

  // Strategy 1: with status column (exclude retired)
  const { data: withStatus, error: statusErr }: any = await supabase
    .from('documents' as any)
    .select('id, org_id, title, policy_domain, status')
    .not('policy_domain', 'is', null)

  if (!statusErr && withStatus) {
    policies = withStatus.filter((d: any) => {
      const st = d.status || 'draft'
      return st !== 'retired'
    })
  } else {
    // Strategy 2: status column doesn't exist — get all with policy_domain
    const { data: allDomain }: any = await supabase
      .from('documents' as any)
      .select('id, org_id, title, policy_domain')
      .not('policy_domain', 'is', null)
    policies = allDomain || []
  }

  let total_created = 0
  let total_updated = 0
  let total_skipped = 0

  for (const policy of policies) {
    const result = await mapPolicyToRequirements(policy.id)
    total_created += result.created
    total_updated += result.updated
    total_skipped += result.skipped
  }

  return {
    policies_processed: policies.length,
    total_created,
    total_updated,
    total_skipped,
  }
}

/**
 * Find requirements that have NO active policy mapping — organizational gaps.
 * These represent areas where the organization needs to create new policies.
 *
 * Only counts mappings from non-draft policies as "covered".
 * Newly created policies in draft status do NOT resolve gaps —
 * they must be set to live/complete first.
 */
export async function getOrganizationalGaps(): Promise<Array<{
  requirement_id: string
  control_id: string
  title: string
  description: string | null
  regulation_id: string
  regulation_name: string
  suggested_policy_domain: string | null
  draft_policies: Array<{ id: string; title: string }> | null
}>> {
  const supabase = createAdminClient()

  // Get all requirements
  const { data: allReqs }: any = await supabase
    .from('regulation_requirements' as any)
    .select('id, control_id, title, description, regulation_id, regulations!inner(name)')

  // Get all active mappings with their policy IDs
  const { data: mappedReqs }: any = await supabase
    .from('policy_regulation_mappings' as any)
    .select('requirement_id, policy_id')
    .eq('is_active', true)

  // Get all policy documents with their status, title, and policy_domain.
  // Try with 'status' first; if the column doesn't exist (migration 00015),
  // fall back to selecting without it (all policies treated as active).
  let policyMap = new Map<string, { id: string; title: string; status: string; policy_domain: string | null }>()
  let activePolicyIds = new Set<string>()
  let draftPolicyIds = new Set<string>()
  // Domain → draft policies (for fallback when no mapping exists)
  const draftPoliciesByDomain = new Map<string, Array<{ id: string; title: string }>>()

  // Strategy 1: with status column
  const { data: allPolicies, error: policyErr }: any = await supabase
    .from('documents' as any)
    .select('id, title, status, policy_domain')

  if (!policyErr && allPolicies) {
    for (const p of allPolicies) {
      const st = p.status || 'draft'
      policyMap.set(p.id, { id: p.id, title: p.title, status: st, policy_domain: p.policy_domain })
      if (st !== 'draft' && st !== 'generating') {
        activePolicyIds.add(p.id)
      } else {
        draftPolicyIds.add(p.id)
        if (p.policy_domain) {
          if (!draftPoliciesByDomain.has(p.policy_domain)) {
            draftPoliciesByDomain.set(p.policy_domain, [])
          }
          draftPoliciesByDomain.get(p.policy_domain)!.push({ id: p.id, title: p.title })
        }
      }
    }
  } else {
    // Strategy 2: status column doesn't exist — get all docs, treat all as active
    console.warn('[getOrganizationalGaps] status column missing, treating all policies as active')
    const { data: allDocs }: any = await supabase
      .from('documents' as any)
      .select('id, title, policy_domain')

    if (allDocs) {
      for (const p of allDocs) {
        policyMap.set(p.id, { id: p.id, title: p.title, status: 'active', policy_domain: p.policy_domain })
        activePolicyIds.add(p.id)
      }
    }
  }

  if (!allReqs) return []

  console.log(`[getOrganizationalGaps] ${allReqs.length} requirements, ${(mappedReqs || []).length} active mappings, ${activePolicyIds.size} active policies, ${draftPolicyIds.size} draft policies`)

  // Only count mappings where the policy is active (non-draft)
  const mappedIds = new Set(
    (mappedReqs || [])
      .filter((m: any) => activePolicyIds.has(m.policy_id))
      .map((m: any) => m.requirement_id)
  )

  console.log(`[getOrganizationalGaps] ${mappedIds.size} requirements covered by active policies, ${allReqs.length - mappedIds.size} uncovered (gaps)`)

  // Build a lookup: requirement_id → draft policies that map to it
  const draftPoliciesByReq = new Map<string, Array<{ id: string; title: string }>>()
  for (const m of (mappedReqs || [])) {
    if (draftPolicyIds.has(m.policy_id)) {
      const policy = policyMap.get(m.policy_id)
      if (policy) {
        if (!draftPoliciesByReq.has(m.requirement_id)) {
          draftPoliciesByReq.set(m.requirement_id, [])
        }
        const list = draftPoliciesByReq.get(m.requirement_id)!
        // Avoid duplicates
        if (!list.some(p => p.id === policy.id)) {
          list.push({ id: policy.id, title: policy.title })
        }
      }
    }
  }

  // Find unmapped requirements (not covered by active policies)
  const gaps = allReqs
    .filter((r: any) => !mappedIds.has(r.id))
    .map((r: any) => {
      const suggested = suggestPolicyDomain(r.control_id, r.title)

      // Try mapping-based draft lookup first, then fall back to domain-based
      let drafts = draftPoliciesByReq.get(r.id) || null
      if (!drafts && suggested) {
        drafts = draftPoliciesByDomain.get(suggested) || null
      }

      return {
        requirement_id: r.id,
        control_id: r.control_id,
        title: r.title,
        description: r.description,
        regulation_id: r.regulation_id,
        regulation_name: (r.regulations as any)?.name || 'Unknown',
        suggested_policy_domain: suggested,
        draft_policies: drafts,
      }
    })

  return gaps
}

/**
 * Check if a word appears as a whole word (not a substring) in text.
 * e.g. hasWord("data accessed", "access") → false
 *      hasWord("access control", "access") → true
 */
function hasWord(text: string, word: string): boolean {
  const re = new RegExp(`\\b${word}\\b`, 'i')
  return re.test(text)
}

/**
 * Check if any of the phrases appear as whole words/phrases in text.
 */
function hasAnyWord(text: string, words: string[]): boolean {
  return words.some(w => hasWord(text, w))
}

/**
 * Suggest which policy domain should cover a requirement based on its control_id and title.
 *
 * Uses a scoring approach: each domain accumulates a score from keyword matches.
 * The domain with the highest score wins. This avoids ordering bugs where
 * "breach notification" matched "access" before "breach".
 */
export function suggestPolicyDomain(controlId: string, title: string): string | null {
  // ISO 27001 Annex A mapping (most precise — takes priority)
  const isoMap: Record<string, string> = {
    'A.5': 'information_security',
    'A.6': 'organization_of_security',
    'A.7': 'physical_security',
    'A.8': 'asset_management',
    'A.9': 'access_control',
    'A.10': 'cryptography',
    'A.11': 'physical_security',
    'A.12': 'operations_security',
    'A.13': 'communications_security',
    'A.14': 'system_acquisition',
    'A.15': 'supplier_relationships',
    'A.16': 'incident_management',
    'A.17': 'business_continuity',
    'A.18': 'compliance',
  }

  for (const [prefix, domain] of Object.entries(isoMap)) {
    if (controlId.startsWith(prefix)) return domain
  }

  const lower = title.toLowerCase()
  const cidLower = controlId.toLowerCase()

  // Score each domain based on keyword matches. More specific / multi-word
  // phrases score higher than single-word matches.
  const scores: Record<string, number> = {}

  function addScore(domain: string, points: number) {
    scores[domain] = (scores[domain] || 0) + points
  }

  // --- Incident management (check BEFORE access_control so "breach" beats "accessed") ---
  // Multi-word phrases (high specificity → 3 points)
  if (hasAnyWord(lower, ['breach notification', 'incident response', 'security incident', 'security compromise', 'incident management'])) addScore('incident_management', 3)
  // Single keywords (1 point each)
  if (hasWord(lower, 'incident')) addScore('incident_management', 1)
  if (hasWord(lower, 'breach')) addScore('incident_management', 1)
  if (hasWord(lower, 'breaches')) addScore('incident_management', 1)

  // --- Privacy / data protection ---
  // Multi-word phrases (3 points)
  const privacyPhrases = [
    'personal data', 'data subject', 'data protection', 'right to know',
    'right to delete', 'right to correct', 'right to access', 'data portability',
    'consumer rights', 'individual rights', 'processing principles', 'legal bases',
    'purpose limitation', 'cross-border', 'international transfer', 'transborder',
    'processor requirement', 'parental consent', 'sensitive personal',
    'disclosure categories', 'collection of personal', 'use or disclosure',
    'processing condition', 'unsolicited communication', 'proper acquisition',
    'notice of purpose', 'limiting use', 'limiting collection', 'amendment rights',
  ]
  if (hasAnyWord(lower, privacyPhrases)) addScore('privacy', 3)
  // Single keywords (1 point)
  if (hasAnyWord(lower, ['privacy', 'consent', 'opt-out', 'lawfulness', 'controller', 'cookies', 'eprivacy'])) addScore('privacy', 1)

  // --- Access control ---
  if (hasAnyWord(lower, ['access control', 'access management', 'identity management'])) addScore('access_control', 3)
  if (hasWord(lower, 'authentication')) addScore('access_control', 1)
  if (hasWord(lower, 'identity')) addScore('access_control', 1)
  // Only match "access" as a standalone concept, not "accessed" or "data access" in other contexts
  if (hasWord(lower, 'access') && !hasWord(lower, 'accessed') && !hasWord(lower, 'right to access')) addScore('access_control', 1)

  // --- Risk management ---
  if (hasAnyWord(lower, ['risk management', 'risk assessment', 'risk analysis'])) addScore('risk_management', 3)
  if (hasWord(lower, 'risk')) addScore('risk_management', 1)

  // --- Cryptography ---
  if (hasAnyWord(lower, ['protect data in transit', 'data at rest'])) addScore('cryptography', 3)
  if (hasAnyWord(lower, ['encryption', 'cryptograph', 'cryptographic'])) addScore('cryptography', 1)

  // --- Third-party / supplier relationships ---
  if (hasAnyWord(lower, ['third party', 'third-party', 'vendor management', 'supplier management'])) addScore('supplier_relationships', 3)
  if (hasAnyWord(lower, ['vendor', 'supplier', 'pretexting'])) addScore('supplier_relationships', 1)

  // --- Network security ---
  if (hasAnyWord(lower, ['network security', 'network segmentation'])) addScore('network_security', 3)
  if (hasAnyWord(lower, ['network', 'firewall', 'malware', 'dns', 'registries'])) addScore('network_security', 1)

  // --- Business continuity ---
  if (hasAnyWord(lower, ['disaster recovery', 'business continuity', 'resilience testing'])) addScore('business_continuity', 3)
  if (hasAnyWord(lower, ['continuity', 'contingency'])) addScore('business_continuity', 1)

  // --- Compliance / governance ---
  if (hasAnyWord(lower, ['internal control', 'corporate responsibility', 'annual reporting', 'real-time disclosure'])) addScore('compliance', 3)
  if (hasWord(lower, 'compliance')) addScore('compliance', 1)
  if (cidLower.startsWith('section')) addScore('compliance', 1)

  // --- Physical security ---
  if (hasAnyWord(lower, ['physical security', 'physical access'])) addScore('physical_security', 3)
  if (hasAnyWord(lower, ['physical', 'environmental'])) addScore('physical_security', 1)

  // --- Change management ---
  if (hasAnyWord(lower, ['change management', 'secure configuration'])) addScore('change_management', 3)
  if (hasWord(lower, 'configuration')) addScore('change_management', 1)

  // --- Secure development ---
  if (hasAnyWord(lower, ['secure development', 'security testing'])) addScore('secure_development', 3)
  if (hasWord(lower, 'design')) addScore('secure_development', 1)

  // --- Data classification / retention ---
  if (hasAnyWord(lower, ['data classification', 'data minimization', 'stored account data'])) addScore('data_classification', 3)
  if (hasAnyWord(lower, ['retention', 'document retention'])) addScore('data_retention', 1)

  // --- Operations security ---
  if (hasAnyWord(lower, ['system and information integrity', 'system and communication'])) addScore('operations_security', 3)
  if (hasWord(lower, 'planning')) addScore('operations_security', 1)

  // --- Information security (catch-all) ---
  if (hasAnyWord(lower, ['control environment', 'information sharing', 'open and transparent'])) addScore('information_security', 1)

  // Return the domain with the highest score, or null if no matches
  let bestDomain: string | null = null
  let bestScore = 0
  for (const [domain, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score
      bestDomain = domain
    }
  }

  return bestDomain
}

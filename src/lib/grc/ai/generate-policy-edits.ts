/**
 * Policy Edit Generator — AI-powered edit suggestions for existing policies.
 *
 * Takes a document ID and uncovered requirements, then generates section-level
 * edits (new sections or modifications) to address compliance gaps.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates'
import { generateContent } from './models'
import { retryWithBackoff } from './retry-handler'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'
const DEFAULT_PROJECT_ID = '00000000-0000-0000-0000-000000000002'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SectionEdit {
  section_id: string | null       // null = new section
  section_title: string
  edit_type: 'add_section' | 'modify_section'
  original_content: string | null
  proposed_content: string
  rationale: string
  requirements_addressed: string[]
}

interface UncoveredRequirement {
  control_id: string
  title: string
  framework: string
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

export async function generatePolicyEdits(
  documentId: string,
  uncoveredRequirements: UncoveredRequirement[]
): Promise<{ edits: SectionEdit[]; summary: string }> {
  const supabase = createAdminClient()

  // 1. Fetch document and its policy domain
  const { data: doc }: any = await supabase
    .from('documents' as any)
    .select('id, title, policy_domain')
    .eq('id', documentId)
    .single()

  if (!doc) throw new Error(`Document not found: ${documentId}`)

  // 2. Fetch existing sections with current content
  const { data: sections }: any = await supabase
    .from('document_sections' as any)
    .select('id, title, order_index, depth, active_version_id')
    .eq('document_id', documentId)
    .order('order_index')

  // Get content for each section via active_version_id
  const sectionContents = new Map<string, { id: string; title: string; content: string; order: number }>()
  for (const s of sections || []) {
    let content = ''
    if (s.active_version_id) {
      const { data: ver }: any = await supabase
        .from('section_versions' as any)
        .select('content')
        .eq('id', s.active_version_id)
        .single()
      content = ver?.content || ''
    }
    sectionContents.set(s.id, {
      id: s.id,
      title: s.title,
      content,
      order: s.order_index,
    })
  }

  // 3. Find matching template for section structure
  const template = POLICY_TEMPLATES.find(t => t.domain === doc.policy_domain)
  const templateSections = template?.sections || []

  // 4. Map requirements to template sections
  const reqsBySection = new Map<string, UncoveredRequirement[]>()
  for (const req of uncoveredRequirements) {
    // Try to match requirement to a template section by keyword overlap
    let bestSection = templateSections.length > 0 ? templateSections[0].title : 'General'
    let bestScore = 0

    for (const ts of templateSections) {
      const score = computeRelevance(req, ts.title, ts.summary)
      if (score > bestScore) {
        bestScore = score
        bestSection = ts.title
      }
    }

    if (!reqsBySection.has(bestSection)) reqsBySection.set(bestSection, [])
    reqsBySection.get(bestSection)!.push(req)
  }

  // 5. Generate edits per section group
  const edits: SectionEdit[] = []

  for (const [sectionTitle, reqs] of reqsBySection) {
    // Find existing section by title similarity
    const existingSection = findExistingSection(sectionTitle, sectionContents)

    if (existingSection) {
      // Modify existing section (even if content is empty — section exists, so don't duplicate)
      const proposed = existingSection.content
        ? await generateModification(doc.title, existingSection.title, existingSection.content, reqs)
        : await generateNewSection(doc.title, existingSection.title, reqs)
      edits.push({
        section_id: existingSection.id,
        section_title: existingSection.title,
        edit_type: 'modify_section',
        original_content: existingSection.content || null,
        proposed_content: proposed,
        rationale: `Adds coverage for ${reqs.length} uncovered requirement${reqs.length !== 1 ? 's' : ''}: ${reqs.map(r => r.control_id).join(', ')}`,
        requirements_addressed: reqs.map(r => r.control_id),
      })
    } else {
      // Add new section
      const proposed = await generateNewSection(doc.title, sectionTitle, reqs)
      edits.push({
        section_id: null,
        section_title: sectionTitle,
        edit_type: 'add_section',
        original_content: null,
        proposed_content: proposed,
        rationale: `New section to address ${reqs.length} requirement${reqs.length !== 1 ? 's' : ''}: ${reqs.map(r => r.control_id).join(', ')}`,
        requirements_addressed: reqs.map(r => r.control_id),
      })
    }
  }

  const totalReqs = uncoveredRequirements.length
  const summary = `AI proposed ${edits.length} change${edits.length !== 1 ? 's' : ''} to address ${totalReqs} gap${totalReqs !== 1 ? 's' : ''} in "${doc.title}".`

  return { edits, summary }
}

// ---------------------------------------------------------------------------
// AI generation helpers
// ---------------------------------------------------------------------------

async function generateModification(
  docTitle: string,
  sectionTitle: string,
  existingContent: string,
  requirements: UncoveredRequirement[]
): Promise<string> {
  const reqList = requirements
    .map(r => `- ${r.control_id} (${r.framework}): ${r.title}`)
    .join('\n')

  const prompt = `You are a GRC policy editor. Modify an existing policy section to address additional compliance requirements.

DOCUMENT: ${docTitle}
SECTION: ${sectionTitle}

EXISTING CONTENT:
${existingContent}

NEW REQUIREMENTS TO ADDRESS:
${reqList}

RULES:
1. Preserve ALL existing content — do not remove or rephrase existing text.
2. Add new paragraphs or subsections to address each uncovered requirement.
3. Use formal policy language with "shall" for requirements.
4. Reference the specific control IDs (e.g., A.9.1) where relevant.
5. Keep additions proportional — typically 1-3 paragraphs per requirement.
6. Use ### subheadings for new subsections if adding multiple requirements.

Write the complete updated section now (including the preserved existing content and new additions).`

  return retryWithBackoff(() =>
    generateContent('policy_generation', prompt, { maxTokens: 8192 })
  )
}

async function generateNewSection(
  docTitle: string,
  sectionTitle: string,
  requirements: UncoveredRequirement[]
): Promise<string> {
  const reqList = requirements
    .map(r => `- ${r.control_id} (${r.framework}): ${r.title}`)
    .join('\n')

  const prompt = `You are a GRC policy writer. Write a new policy section to address compliance requirements.

DOCUMENT: ${docTitle}
NEW SECTION: ${sectionTitle}

REQUIREMENTS TO ADDRESS:
${reqList}

RULES:
1. Write in formal policy language. Be specific and actionable.
2. Use "shall" for requirements, "should" for recommendations.
3. Reference specific control IDs where relevant.
4. Keep the section to approximately 800-1200 tokens.
5. Use ### subheadings to organize if addressing multiple requirements.

Write the section now.`

  return retryWithBackoff(() =>
    generateContent('policy_generation', prompt, { maxTokens: 4096 })
  )
}

// ---------------------------------------------------------------------------
// Matching helpers
// ---------------------------------------------------------------------------

function computeRelevance(
  req: UncoveredRequirement,
  sectionTitle: string,
  sectionSummary: string
): number {
  const target = `${sectionTitle} ${sectionSummary}`.toLowerCase()
  const words = req.title.toLowerCase().split(/\s+/).filter(w => w.length > 3)
  let matches = 0
  for (const word of words) {
    if (target.includes(word)) matches++
  }
  return words.length > 0 ? matches / words.length : 0
}

function findExistingSection(
  targetTitle: string,
  sections: Map<string, { id: string; title: string; content: string; order: number }>
): { id: string; title: string; content: string } | null {
  const target = targetTitle.toLowerCase()

  // Exact match first
  for (const [, s] of sections) {
    if (s.title.toLowerCase() === target) return s
  }

  // Partial match (target is substring of section title or vice versa)
  for (const [, s] of sections) {
    const st = s.title.toLowerCase()
    if (st.includes(target) || target.includes(st)) return s
  }

  // Word overlap scoring
  const targetWords = target.split(/\s+/).filter(w => w.length > 3)
  let bestMatch: { id: string; title: string; content: string } | null = null
  let bestScore = 0

  for (const [, s] of sections) {
    const sWords = s.title.toLowerCase().split(/\s+/)
    const overlap = targetWords.filter(w => sWords.some(sw => sw.includes(w))).length
    const score = targetWords.length > 0 ? overlap / targetWords.length : 0
    if (score > bestScore && score >= 0.5) {
      bestScore = score
      bestMatch = s
    }
  }

  return bestMatch
}

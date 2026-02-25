import { generateContent } from './models'
import { retryWithBackoff } from './retry-handler'
import { PolicyTemplate } from '@/lib/grc/config/policy-templates'
import { LedgerEntry } from './build-ledger'
import { debugLog } from '@/lib/utils/debug-logger'

const SRC = 'ai/generate-policy'

interface OrgContext {
  companyName: string
  industry: string
  employeeCount: string
  frameworks: string[]
  infrastructure: string
  description?: string
  cloudProviders?: string[]
  dataTypes?: string[]
  headquartersCountry?: string
  operatingCountries?: string
}

interface GeneratePolicyInput {
  template: PolicyTemplate
  orgContext: OrgContext
  doNotCover: LedgerEntry[]
  batchPolicyNames?: string[]
}

export async function generatePolicy(input: GeneratePolicyInput): Promise<string> {
  const { template, orgContext, doNotCover, batchPolicyNames } = input

  debugLog.info(SRC, 'generatePolicy called', {
    domain: template.domain,
    displayName: template.display_name,
    templateSections: template.sections.length,
    orgName: orgContext.companyName,
    industry: orgContext.industry,
    frameworks: orgContext.frameworks,
    doNotCoverCount: doNotCover.length,
    batchPolicyCount: batchPolicyNames?.length || 0,
  })

  const sectionsOutline = template.sections
    .filter(s => s.title.toLowerCase() !== 'definitions')
    .map((s, i) => {
      const indent = s.depth === 1 ? '' : '  '
      return `${indent}${i + 1}. ${s.title} — ${s.summary}`
    })
    .join('\n')

  const doNotCoverBlock = doNotCover.length > 0
    ? `\nDO NOT COVER (these topics are addressed in other policies in this ISMS set — you may reference the other policy by name):\n${doNotCover.map(e => `- ${e.topic} → See "${e.coveredIn}"`).join('\n')}\n`
    : ''

  const relatedPoliciesBlock = batchPolicyNames && batchPolicyNames.length > 0
    ? `\nRELATED POLICIES IN THIS ISMS:\n${batchPolicyNames.filter(n => n !== template.display_name).map(n => `- ${n}`).join('\n')}\n`
    : ''

  const prompt = `You are a senior GRC consultant creating a complete, publication-ready policy document. Write the ENTIRE document in one response.

ORGANIZATION PROFILE:
  Company: ${orgContext.companyName}
  Industry: ${orgContext.industry}
  Employees: ${orgContext.employeeCount}
  Headquarters: ${orgContext.headquartersCountry || 'Not specified'}
  Operating Countries: ${orgContext.operatingCountries || 'Not specified'}
  Compliance Frameworks: ${orgContext.frameworks.join(', ') || 'ISO 27001'}
  Infrastructure: ${orgContext.infrastructure}
  ${orgContext.cloudProviders?.length ? `Cloud Providers: ${orgContext.cloudProviders.join(', ')}` : ''}
  ${orgContext.dataTypes?.length ? `Data Types Handled: ${orgContext.dataTypes.join(', ')}` : ''}
  ${orgContext.description ? `Description: ${orgContext.description}` : ''}

DOCUMENT TO CREATE: ${template.display_name}
PURPOSE: ${template.description}
ISO REFERENCE: ${template.iso_reference}
APPLICABLE FRAMEWORKS: ${template.relevant_frameworks.join(', ')}

SECTIONS TO INCLUDE:
${sectionsOutline}
${doNotCoverBlock}${relatedPoliciesBlock}
DEFINITIONS:
Do NOT include a Definitions section. All definitions are maintained in a separate central ISMS Definitions Document. You may use defined terms (bold on first use) but do not define them inline.

FORMATTING REQUIREMENTS:
1. Begin with this exact header block (fill in the values):
   | Field | Value |
   |---|---|
   | **Policy Title** | ${template.display_name} |
   | **Document ID** | POL-${template.iso_reference.replace(/[^A-Z0-9]/g, '')}-001 |
   | **Version** | 1.0 |
   | **Classification** | Internal |
   | **Effective Date** | TBD |
   | **Next Review Date** | TBD |
   | **Owner** | Information Security |
   | **Approved By** | TBD |

2. After the header, include a Table of Contents listing all sections.

3. Formatting rules:
   - Use # for the document title, ## for main sections, ### for subsections
   - Use bulleted lists (- ) for requirements, procedures, and enumerated items
   - Use numbered lists (1. ) for sequential steps or processes
   - Use "shall" for mandatory requirements
   - Use "should" for recommendations
   - Use "may" for permissions
   - Bold key terms on first use
   - Keep paragraphs short (2-4 sentences max)
   - Every section must have substantive content (150-400 words per main section)

4. Content rules:
   - Be specific and actionable — no vague platitudes
   - Reference applicable standards (${template.relevant_frameworks.join(', ')}) where relevant
   - Use the organization's actual context (company name, industry, infrastructure)
   - Cross-reference related policies by name where appropriate
   - Do NOT repeat content that belongs in other policies (see DO NOT COVER list)

5. Target length: 4,000-7,000 words (10-15 pages when formatted)

Write the complete policy document now.`

  debugLog.info(SRC, 'Prompt built', { promptLength: prompt.length })
  debugLog.debug(SRC, 'Prompt preview (first 500 chars)', { preview: prompt.slice(0, 500) })

  const startTime = Date.now()
  try {
    const result = await retryWithBackoff(async () => {
      debugLog.info(SRC, 'Calling generateContent (policy_generation)')
      return generateContent('policy_generation', prompt)
    })

    const duration = Date.now() - startTime
    debugLog.info(SRC, 'generatePolicy complete', {
      resultLength: result.length,
      durationMs: duration,
      durationSec: Math.round(duration / 1000),
      preview: result.slice(0, 200),
    })

    return result
  } catch (err) {
    const duration = Date.now() - startTime
    debugLog.error(SRC, 'generatePolicy FAILED', {
      error: err instanceof Error ? err.message : String(err),
      durationMs: duration,
    })
    throw err
  }
}

import { generateContent } from './models'
import { retryWithBackoff } from './retry-handler'

interface GenerationContext {
  companyName: string
  industry: string
  employeeCount: string
  frameworks: string[]
  infrastructure: string
  description?: string
}

interface SectionInput {
  documentTitle: string
  documentType: string
  sectionTitle: string
  sectionSummary: string
  sectionIndex: number
  totalSections: number
  priorDefinitions: string[]
  relevantStandards: string[]
  orgContext: GenerationContext
  targetTokens?: number
}

export async function generateSection(input: SectionInput): Promise<string> {
  const targetTokens = input.targetTokens || 1200

  const prompt = `You are a GRC policy writer. Write section content for a ${input.documentType}.

ORGANIZATION:
  Company: ${input.orgContext.companyName}
  Industry: ${input.orgContext.industry}
  Employees: ${input.orgContext.employeeCount}
  Frameworks: ${input.orgContext.frameworks.join(', ')}
  Infrastructure: ${input.orgContext.infrastructure}
${input.orgContext.description ? `  Description: ${input.orgContext.description}` : ''}

DOCUMENT: ${input.documentTitle}
SECTION ${input.sectionIndex + 1}/${input.totalSections}: ${input.sectionTitle}
SCOPE: ${input.sectionSummary}

${input.priorDefinitions.length > 0 ? `TERMS DEFINED IN PRIOR SECTIONS (reference, don't redefine):\n${input.priorDefinitions.map(d => `- ${d}`).join('\n')}` : ''}

${input.relevantStandards.length > 0 ? `APPLICABLE STANDARDS:\n${input.relevantStandards.map(s => `- ${s}`).join('\n')}` : ''}

RULES:
1. Write in formal policy language. Be specific and actionable.
2. Include "shall" statements for requirements, "should" for recommendations.
3. Reference applicable standards/regulations where relevant.
4. Keep section to approximately ${targetTokens} tokens.
5. Use ### subheadings to organize content where appropriate.
6. Do not repeat definitions or requirements from prior sections.

Write the section now.`

  const result = await retryWithBackoff(async () => {
    return generateContent('policy_generation', prompt)
  })

  return result
}

export async function generateAllSections(
  sections: Array<{ title: string; summary: string }>,
  documentTitle: string,
  documentType: string,
  orgContext: GenerationContext,
  relevantStandards: string[],
  onProgress?: (completed: number, total: number) => void
): Promise<Map<number, string>> {
  const results = new Map<number, string>()
  const priorDefinitions: string[] = []

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i]
    const content = await generateSection({
      documentTitle,
      documentType,
      sectionTitle: section.title,
      sectionSummary: section.summary,
      sectionIndex: i,
      totalSections: sections.length,
      priorDefinitions: [...priorDefinitions],
      relevantStandards,
      orgContext,
    })

    results.set(i, content)

    if (section.title.toLowerCase().includes('definition')) {
      const lines = content.split('\n').filter(l => l.startsWith('- ') || l.startsWith('* '))
      priorDefinitions.push(...lines.map(l => l.replace(/^[-*]\s+/, '').split(':')[0].trim()).filter(Boolean))
    }

    onProgress?.(i + 1, sections.length)
  }

  return results
}

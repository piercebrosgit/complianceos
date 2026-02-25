import { PolicyTemplate, POLICY_TEMPLATES } from '@/lib/grc/config/policy-templates'

export interface LedgerEntry {
  topic: string
  coveredIn: string
}

export function buildDoNotCoverLedger(
  targetDomain: string,
  allSelectedDomains: string[],
  existingPolicies?: Array<{ policy_domain: string; title: string; content?: string }>
): LedgerEntry[] {
  const ledger: LedgerEntry[] = []
  const targetTemplate = POLICY_TEMPLATES.find(t => t.domain === targetDomain)
  if (!targetTemplate) return ledger

  const targetTopics = new Set(
    targetTemplate.sections.map(s => s.title.toLowerCase())
  )

  const otherDomains = allSelectedDomains.filter(d => d !== targetDomain)

  for (const otherDomain of otherDomains) {
    const otherTemplate = POLICY_TEMPLATES.find(t => t.domain === otherDomain)
    if (!otherTemplate) continue

    for (const section of otherTemplate.sections) {
      const sectionLower = section.title.toLowerCase()

      if (['purpose', 'scope', 'definitions', 'roles & responsibilities',
           'compliance & enforcement', 'review & revision history'].includes(sectionLower)) {
        continue
      }

      const sectionKeywords = extractKeywords(section.title + ' ' + section.summary)
      const targetKeywords = new Set<string>()
      for (const ts of targetTemplate.sections) {
        extractKeywords(ts.title + ' ' + ts.summary).forEach(k => targetKeywords.add(k))
      }

      const overlap = sectionKeywords.filter(k => targetKeywords.has(k))
      if (overlap.length >= 2 && !targetTopics.has(sectionLower)) {
        ledger.push({
          topic: section.title,
          coveredIn: otherTemplate.display_name,
        })
      }
    }
  }

  if (existingPolicies) {
    for (const existing of existingPolicies) {
      if (existing.policy_domain === targetDomain) continue
      const existingTemplate = POLICY_TEMPLATES.find(t => t.domain === existing.policy_domain)
      if (!existingTemplate) continue

      for (const section of existingTemplate.sections) {
        const sectionLower = section.title.toLowerCase()
        if (['purpose', 'scope', 'definitions', 'roles & responsibilities',
             'compliance & enforcement', 'review & revision history'].includes(sectionLower)) {
          continue
        }

        if (!allSelectedDomains.includes(existing.policy_domain || '')) {
          ledger.push({
            topic: section.title,
            coveredIn: existing.title,
          })
        }
      }
    }
  }

  const seen = new Set<string>()
  return ledger.filter(entry => {
    const key = `${entry.topic}|${entry.coveredIn}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function extractKeywords(text: string): string[] {
  const stopWords = new Set([
    'the', 'and', 'or', 'of', 'for', 'in', 'to', 'a', 'an', 'is', 'are',
    'with', 'by', 'on', 'at', 'from', 'as', 'all', 'be', 'has', 'have',
    'including', 'based', 'their', 'its', 'that', 'this', 'each', 'any',
  ])
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3 && !stopWords.has(w))
}

export function buildBatchLedger(
  selectedDomains: string[],
  existingPolicies?: Array<{ policy_domain: string; title: string; content?: string }>
): Map<string, LedgerEntry[]> {
  const result = new Map<string, LedgerEntry[]>()
  for (const domain of selectedDomains) {
    result.set(domain, buildDoNotCoverLedger(domain, selectedDomains, existingPolicies))
  }
  return result
}

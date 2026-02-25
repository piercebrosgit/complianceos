/**
 * Requirement Normalization
 *
 * Reads existing regulations table, parses requirements_json.articles[],
 * and upserts each article as a row in regulation_requirements.
 */

import { createAdminClient } from '@/lib/supabase/admin'

interface NormalizationResult {
  regulation_name: string
  created: number
  updated: number
  errors: string[]
}

/**
 * Normalize a single regulation's articles into regulation_requirements rows.
 */
export async function normalizeRegulation(regulationId: string): Promise<NormalizationResult> {
  const supabase = createAdminClient()
  const result: NormalizationResult = { regulation_name: '', created: 0, updated: 0, errors: [] }

  const { data: regulation, error: fetchError }: any = await supabase
    .from('regulations' as any)
    .select('id, name, jurisdiction, effective_date, requirements_json')
    .eq('id', regulationId)
    .single()

  if (fetchError || !regulation) {
    result.errors.push(`Failed to fetch regulation ${regulationId}: ${fetchError?.message}`)
    return result
  }

  result.regulation_name = regulation.name
  const articles = regulation.requirements_json?.articles
  if (!articles || !Array.isArray(articles) || articles.length === 0) {
    return result
  }

  const now = new Date().toISOString()

  for (const article of articles) {
    const { data: existing }: any = await supabase
      .from('regulation_requirements' as any)
      .select('id, version')
      .eq('regulation_id', regulationId)
      .eq('control_id', article.id)
      .maybeSingle()

    const record = {
      regulation_id: regulationId,
      control_id: article.id,
      title: article.title,
      description: article.summary || null,
      full_text: article.summary || null,
      topics: article.topics || [],
      jurisdiction: regulation.jurisdiction,
      effective_date: regulation.effective_date,
      updated_at: now,
    }

    if (existing) {
      const { error }: any = await supabase
        .from('regulation_requirements' as any)
        .update({ ...record, version: (existing.version || 1) + 1 })
        .eq('id', existing.id)

      if (error) {
        result.errors.push(`Failed to update ${article.id}: ${error.message}`)
      } else {
        result.updated++
      }
    } else {
      const { error }: any = await supabase
        .from('regulation_requirements' as any)
        .insert({ ...record, version: 1, created_at: now })

      if (error) {
        result.errors.push(`Failed to insert ${article.id}: ${error.message}`)
      } else {
        result.created++
      }
    }
  }

  return result
}

/**
 * Normalize all regulations' articles into regulation_requirements.
 */
export async function normalizeAllRegulations(): Promise<{
  results: NormalizationResult[]
  total_created: number
  total_updated: number
}> {
  const supabase = createAdminClient()

  const { data: regulations, error }: any = await supabase
    .from('regulations' as any)
    .select('id')
    .order('name')

  if (error || !regulations) {
    throw new Error(`Failed to fetch regulations: ${error?.message}`)
  }

  const results: NormalizationResult[] = []
  let total_created = 0
  let total_updated = 0

  for (const reg of regulations) {
    const result = await normalizeRegulation(reg.id)
    results.push(result)
    total_created += result.created
    total_updated += result.updated
  }

  return { results, total_created, total_updated }
}

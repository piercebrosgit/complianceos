/**
 * Feed Processor
 *
 * Pipeline:
 *   1. Fetch RSS/Atom feeds
 *   2. LLM classify (Flash Lite): regulatory change vs commentary
 *   3. If change: extract structured requirements via LLM (Flash)
 *   4. Upsert into regulation_requirements with incremented version
 *   5. Trigger re-assessment for affected policies
 *   6. Generate compliance alert
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { generateContent } from '@/lib/grc/ai/models'
import { retryWithBackoff } from '@/lib/grc/ai/retry-handler'
import Parser from 'rss-parser'
import type { FeedClassification } from './types'

const parser = new Parser({
  timeout: 30000,
  headers: { 'User-Agent': 'GRC-in-a-Box/1.0 Compliance Monitor' },
})

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

// ─── Classification ───────────────────────────────────────────────────────────

function classificationPrompt(title: string, summary: string): string {
  return `You are a regulatory intelligence classifier. Determine if this RSS feed item represents an actual regulatory change or just commentary.

TITLE: "${title}"
SUMMARY: "${summary}"

Respond with EXACTLY one word:
- REGULATORY_CHANGE — if this is an actual new rule, amendment, enforcement action, or official guidance
- GUIDANCE — if this is official guidance or interpretation but not a rule change
- COMMENTARY — if this is news, analysis, opinion, or blog post about regulations

Just one word. No explanation.`
}

async function classifyItem(title: string, summary: string): Promise<{
  classification: FeedClassification
  confidence: number
  raw: string
}> {
  const prompt = classificationPrompt(title, summary || '')
  const raw = await retryWithBackoff(() =>
    generateContent('feed_classification', prompt)
  )

  const word = raw.trim().toUpperCase()
  let classification: FeedClassification = 'unclassified'
  let confidence = 0.5

  if (word.includes('REGULATORY_CHANGE') || word.includes('REGULATORY CHANGE')) {
    classification = 'regulatory_change'
    confidence = 0.85
  } else if (word.includes('GUIDANCE')) {
    classification = 'guidance'
    confidence = 0.8
  } else if (word.includes('COMMENTARY')) {
    classification = 'commentary'
    confidence = 0.8
  }

  return { classification, confidence, raw }
}

// ─── Requirement Extraction ───────────────────────────────────────────────────

function extractionPrompt(title: string, summary: string, link: string): string {
  return `You are a regulatory analyst. Extract structured requirements from this regulatory change.

TITLE: "${title}"
SUMMARY: "${summary}"
SOURCE: ${link}

Extract any concrete requirements. Respond ONLY with valid JSON (no markdown, no code fences):

{
  "requirements": [
    {
      "control_id": "a short identifier",
      "title": "requirement title",
      "description": "what organizations must do",
      "topics": ["relevant", "topic", "tags"]
    }
  ],
  "affected_regulations": ["names of regulations this relates to, e.g. GDPR, HIPAA"],
  "change_summary": "brief description of what changed"
}

If no concrete requirements can be extracted, return: {"requirements": [], "affected_regulations": [], "change_summary": "..."}`
}

async function extractRequirements(title: string, summary: string, link: string): Promise<any> {
  const prompt = extractionPrompt(title, summary || '', link || '')
  const raw = await retryWithBackoff(() =>
    generateContent('requirement_extraction', prompt)
  )

  let cleaned = raw.trim()
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '')
  }

  return JSON.parse(cleaned)
}

// ─── Feed Processing ──────────────────────────────────────────────────────────

interface ProcessResult {
  feed_source_id: string
  feed_name: string
  items_fetched: number
  items_new: number
  items_classified: number
  regulatory_changes: number
  requirements_extracted: number
  errors: string[]
}

/**
 * Process a single feed source.
 */
export async function processFeedSource(feedSourceId: string): Promise<ProcessResult> {
  const supabase = createAdminClient()
  const result: ProcessResult = {
    feed_source_id: feedSourceId,
    feed_name: '',
    items_fetched: 0,
    items_new: 0,
    items_classified: 0,
    regulatory_changes: 0,
    requirements_extracted: 0,
    errors: [],
  }

  // Fetch feed source
  const { data: source, error: sourceErr }: any = await supabase
    .from('regulatory_feed_sources' as any)
    .select('*')
    .eq('id', feedSourceId)
    .single()

  if (sourceErr || !source) {
    result.errors.push(`Feed source not found: ${feedSourceId}`)
    return result
  }

  result.feed_name = source.name

  // Fetch RSS feed
  let feed
  try {
    feed = await parser.parseURL(source.url)
  } catch (err: any) {
    const errorMsg = `Failed to fetch feed: ${err.message}`
    result.errors.push(errorMsg)
    await supabase
      .from('regulatory_feed_sources' as any)
      .update({ last_error: errorMsg, last_fetched_at: new Date().toISOString() })
      .eq('id', feedSourceId)
    return result
  }

  result.items_fetched = feed.items?.length || 0

  // Update last_fetched_at
  await supabase
    .from('regulatory_feed_sources' as any)
    .update({ last_fetched_at: new Date().toISOString(), last_error: null })
    .eq('id', feedSourceId)

  // Process each item
  for (const item of feed.items || []) {
    const guid = item.guid || item.link || item.title || ''
    if (!guid) continue

    // Check if already processed
    const { data: existing }: any = await supabase
      .from('regulatory_feed_items' as any)
      .select('id')
      .eq('feed_source_id', feedSourceId)
      .eq('guid', guid)
      .maybeSingle()

    if (existing) continue
    result.items_new++

    // Insert feed item
    const { data: inserted, error: insertErr }: any = await supabase
      .from('regulatory_feed_items' as any)
      .insert({
        feed_source_id: feedSourceId,
        guid,
        title: item.title || 'Untitled',
        link: item.link || null,
        published_at: item.pubDate ? new Date(item.pubDate).toISOString() : null,
        summary: item.contentSnippet || item.content || null,
      })
      .select('id')
      .single()

    if (insertErr || !inserted) {
      result.errors.push(`Failed to insert item: ${insertErr?.message}`)
      continue
    }

    // Classify
    try {
      const classification = await classifyItem(item.title || '', item.contentSnippet || item.content || '')
      result.items_classified++

      const isRegulatoryChange = classification.classification === 'regulatory_change'

      let extractedRequirements = null

      // Extract requirements if regulatory change
      if (isRegulatoryChange) {
        result.regulatory_changes++
        try {
          extractedRequirements = await extractRequirements(
            item.title || '',
            item.contentSnippet || item.content || '',
            item.link || ''
          )
          result.requirements_extracted += extractedRequirements?.requirements?.length || 0
        } catch (err: any) {
          result.errors.push(`Extraction failed for "${item.title}": ${err.message}`)
        }
      }

      // Update feed item with classification results
      await supabase
        .from('regulatory_feed_items' as any)
        .update({
          classification: classification.classification,
          classification_confidence: classification.confidence,
          is_regulatory_change: isRegulatoryChange,
          extracted_requirements: extractedRequirements,
          processed_at: new Date().toISOString(),
        })
        .eq('id', inserted.id)

      // Create alert for regulatory changes
      if (isRegulatoryChange) {
        await supabase.from('compliance_alerts' as any).insert({
          org_id: DEFAULT_ORG_ID,
          alert_type: 'regulatory_change',
          severity: 'high',
          title: `Regulatory Change Detected: ${item.title}`,
          description: `Source: ${source.name}\nLink: ${item.link}\n\n${extractedRequirements?.change_summary || ''}`,
          status: 'open',
        })
      }
    } catch (err: any) {
      result.errors.push(`Classification failed for "${item.title}": ${err.message}`)
    }
  }

  return result
}

/**
 * Process all active feed sources.
 */
export async function processAllFeeds(): Promise<{
  results: ProcessResult[]
  total_new: number
  total_changes: number
}> {
  const supabase = createAdminClient()

  const { data: sources, error }: any = await supabase
    .from('regulatory_feed_sources' as any)
    .select('id')
    .eq('is_active', true)

  if (error || !sources) {
    throw new Error(`Failed to fetch feed sources: ${error?.message}`)
  }

  const results: ProcessResult[] = []
  let total_new = 0
  let total_changes = 0

  for (const source of sources) {
    const result = await processFeedSource(source.id)
    results.push(result)
    total_new += result.items_new
    total_changes += result.regulatory_changes
  }

  return { results, total_new, total_changes }
}

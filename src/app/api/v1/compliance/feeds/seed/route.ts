import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { REGULATORY_FEEDS } from '@/lib/grc/config/regulatory-feeds'

/**
 * POST /api/v1/compliance/feeds/seed
 * Seed the regulatory_feed_sources table with known feeds.
 */
export async function POST() {
  try {
    const supabase = createAdminClient()
    let created = 0
    let skipped = 0
    const errors: string[] = []

    for (const feed of REGULATORY_FEEDS) {
      const { data: existing }: any = await supabase
        .from('regulatory_feed_sources' as any)
        .select('id')
        .eq('url', feed.url)
        .maybeSingle()

      if (existing) {
        skipped++
        continue
      }

      const { error }: any = await supabase
        .from('regulatory_feed_sources' as any)
        .insert({
          name: feed.name,
          url: feed.url,
          feed_type: feed.feed_type,
          regulatory_body: feed.regulatory_body,
          jurisdiction: feed.jurisdiction,
          topics: feed.topics,
          is_active: true,
        })

      if (error) {
        errors.push(`${feed.name}: ${error.message}`)
      } else {
        created++
      }
    }

    return NextResponse.json({
      data: { created, skipped, errors, total_in_seed: REGULATORY_FEEDS.length },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

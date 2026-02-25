import { NextResponse } from 'next/server'
import { processFeedSource, processAllFeeds } from '@/lib/grc/compliance/feed-processor'

/**
 * POST /api/v1/compliance/feeds/process
 * Manually trigger feed processing.
 * Body: { feed_source_id?: string } — if omitted, processes all active feeds.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))

    if (body.feed_source_id) {
      const result = await processFeedSource(body.feed_source_id)
      return NextResponse.json({ data: result })
    }

    const results = await processAllFeeds()
    return NextResponse.json({ data: results })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

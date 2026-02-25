import { NextResponse } from 'next/server'
import { processAllFeeds } from '@/lib/grc/compliance/feed-processor'
import { snapshotScores } from '@/lib/grc/compliance/score-calculator'

/**
 * GET /api/v1/cron/process-feeds
 * Vercel cron-compatible endpoint. Runs hourly.
 * Protected with CRON_SECRET env var.
 */
export async function GET(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Process all active feeds
    const feedResults = await processAllFeeds()

    // Snapshot scores after processing
    const snapshotCount = await snapshotScores()

    return NextResponse.json({
      data: {
        feeds: feedResults,
        snapshots_created: snapshotCount,
        processed_at: new Date().toISOString(),
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import { getScoresByRegulation, getOverallScore, snapshotScores } from '@/lib/grc/compliance/score-calculator'

/**
 * GET /api/v1/compliance/scores
 * Get current compliance scores.
 */
export async function GET() {
  try {
    const [overall, byRegulation] = await Promise.all([
      getOverallScore(),
      getScoresByRegulation(),
    ])

    return NextResponse.json({
      data: {
        overall,
        by_regulation: byRegulation,
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * POST /api/v1/compliance/scores
 * Take a snapshot of current scores for trending.
 */
export async function POST() {
  try {
    const count = await snapshotScores()
    return NextResponse.json({ data: { snapshots_created: count } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

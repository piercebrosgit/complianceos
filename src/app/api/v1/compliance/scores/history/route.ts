import { NextResponse } from 'next/server'
import { getScoreHistory } from '@/lib/grc/compliance/score-calculator'

/**
 * GET /api/v1/compliance/scores/history
 * Get score history for trending charts.
 * Query params: regulation_id, days (default 90)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const regulationId = searchParams.get('regulation_id') || undefined
    const days = parseInt(searchParams.get('days') || '90', 10)

    const history = await getScoreHistory({ regulationId, days })
    return NextResponse.json({ data: history })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

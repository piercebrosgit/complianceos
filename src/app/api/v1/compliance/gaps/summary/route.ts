import { NextResponse } from 'next/server'
import { getGapAnalysisSummary } from '@/lib/grc/compliance/gap-analyzer'

/**
 * GET /api/v1/compliance/gaps/summary
 * Returns aggregate gap analysis counts for dashboard display.
 */
export async function GET() {
  try {
    const summary = await getGapAnalysisSummary()
    return NextResponse.json({ data: summary })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

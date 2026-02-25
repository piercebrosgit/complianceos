import { NextResponse } from 'next/server'
import { getDashboardData } from '@/lib/grc/compliance/score-calculator'

/**
 * GET /api/v1/compliance/dashboard
 * Get full dashboard data: overall score, per-regulation breakdown,
 * recent alerts, pending assessment count, score history.
 */
export async function GET() {
  try {
    const data = await getDashboardData()
    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import { normalizeAllRegulations, normalizeRegulation } from '@/lib/grc/compliance/normalize-requirements'

/**
 * POST /api/v1/admin/regulations/normalize
 * Normalize regulation articles into regulation_requirements rows.
 * Body: { regulation_id?: string } — if omitted, normalizes all.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))

    if (body.regulation_id) {
      const result = await normalizeRegulation(body.regulation_id)
      return NextResponse.json({ data: result })
    }

    const results = await normalizeAllRegulations()
    return NextResponse.json({ data: results })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

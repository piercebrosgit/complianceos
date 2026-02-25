import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * GET /api/v1/compliance/feeds
 * List regulatory feed sources.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('active') !== 'false'

    const supabase = createAdminClient()
    let query: any = supabase
      .from('regulatory_feed_sources' as any)
      .select('*')
      .order('name')

    if (activeOnly) query = query.eq('is_active', true)

    const { data, error }: any = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * POST /api/v1/compliance/feeds
 * Add a new feed source.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const supabase = createAdminClient()

    const { data, error }: any = await supabase
      .from('regulatory_feed_sources' as any)
      .insert({
        name: body.name,
        url: body.url,
        feed_type: body.feed_type || 'rss',
        regulatory_body: body.regulatory_body || null,
        jurisdiction: body.jurisdiction || null,
        topics: body.topics || [],
        fetch_interval_minutes: body.fetch_interval_minutes || 60,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

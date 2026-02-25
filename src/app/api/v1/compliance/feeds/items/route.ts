import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * GET /api/v1/compliance/feeds/items
 * List feed items with optional filters.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const feedSourceId = searchParams.get('feed_source_id')
    const classification = searchParams.get('classification')
    const regulatoryOnly = searchParams.get('regulatory_only') === 'true'
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const supabase = createAdminClient()
    let query: any = supabase
      .from('regulatory_feed_items' as any)
      .select(`
        *,
        regulatory_feed_sources!inner(id, name, regulatory_body)
      `)
      .order('published_at', { ascending: false })
      .limit(limit)

    if (feedSourceId) query = query.eq('feed_source_id', feedSourceId)
    if (classification) query = query.eq('classification', classification)
    if (regulatoryOnly) query = query.eq('is_regulatory_change', true)

    const { data, error }: any = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

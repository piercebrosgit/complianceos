import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * GET /api/v1/compliance/alerts
 * List compliance alerts.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'open'
    const severity = searchParams.get('severity')
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const supabase = createAdminClient()
    let query: any = supabase
      .from('compliance_alerts' as any)
      .select('*')
      .eq('org_id', DEFAULT_ORG_ID)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (status !== 'all') query = query.eq('status', status)
    if (severity) query = query.eq('severity', severity)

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
 * POST /api/v1/compliance/alerts
 * Create a compliance alert.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const supabase = createAdminClient()

    const { data, error }: any = await supabase
      .from('compliance_alerts' as any)
      .insert({
        org_id: DEFAULT_ORG_ID,
        alert_type: body.alert_type || 'compliance_gap',
        severity: body.severity || 'medium',
        title: body.title,
        description: body.description,
        regulation_id: body.regulation_id || null,
        affected_document_ids: body.affected_document_ids || [],
        status: 'open',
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

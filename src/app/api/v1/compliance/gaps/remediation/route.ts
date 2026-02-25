import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * GET /api/v1/compliance/gaps/remediation
 * Returns all remediation items for the org.
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')

    let query = supabase
      .from('remediation_items' as any)
      .select('*')
      .eq('org_id', DEFAULT_ORG_ID)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error }: any = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: data || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/compliance/gaps/remediation
 * Update a remediation item (status, assigned_to, etc.)
 */
export async function PATCH(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const body = await req.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    // Add timestamps
    const payload: Record<string, any> = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    if (updates.status === 'completed') {
      payload.completed_at = new Date().toISOString()
    }

    const { data, error }: any = await supabase
      .from('remediation_items' as any)
      .update(payload)
      .eq('id', id)
      .eq('org_id', DEFAULT_ORG_ID)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

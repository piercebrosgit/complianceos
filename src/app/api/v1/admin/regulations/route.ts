import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * GET /api/v1/admin/regulations?jurisdiction=EU&reg_type=regulation
 * List all regulations with optional filtering.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(request.url)
    const jurisdiction = searchParams.get('jurisdiction')
    const regType = searchParams.get('reg_type')

    let query: any = supabase
      .from('regulations' as any)
      .select('*')
      .order('jurisdiction', { ascending: true })
      .order('name', { ascending: true })

    if (jurisdiction) {
      query = query.eq('jurisdiction', jurisdiction)
    }
    if (regType) {
      query = query.eq('reg_type', regType)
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

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * GET /api/v1/compliance/analyze-batch/status
 * Returns the most recent batch analysis job status.
 * ?job_id=xxx — get status for a specific job
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(req.url)
    const jobId = searchParams.get('job_id')

    let query: any = supabase
      .from('batch_analysis_jobs' as any)
      .select('*')
      .eq('org_id', DEFAULT_ORG_ID)

    if (jobId) {
      query = query.eq('id', jobId).single()
    } else {
      query = query.order('created_at', { ascending: false }).limit(1).single()
    }

    const { data, error }: any = await query

    if (error) {
      // No job found is not an error
      if (error.code === 'PGRST116') {
        return NextResponse.json({ data: null })
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

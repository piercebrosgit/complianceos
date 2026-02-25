import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * POST /api/v1/compliance/reset
 * Clear all compliance data (assessments, mappings, scores) for a fresh run.
 * Does NOT delete regulation_requirements — those are stable.
 */
export async function POST() {
  try {
    const supabase = createAdminClient()

    // Order matters due to foreign keys: assessments -> mappings
    const { error: e0 }: any = await supabase
      .from('mapping_compliance_assessments' as any)
      .delete()
      .gte('created_at', '2000-01-01')

    const { error: e1 }: any = await supabase
      .from('compliance_assessments' as any)
      .delete()
      .gte('created_at', '2000-01-01')

    const { error: e2 }: any = await supabase
      .from('compliance_scores' as any)
      .delete()
      .gte('created_at', '2000-01-01')

    const { error: e3 }: any = await supabase
      .from('policy_regulation_mappings' as any)
      .delete()
      .gte('created_at', '2000-01-01')

    const errors = [e0, e1, e2, e3].filter(Boolean).map(e => e!.message)

    return NextResponse.json({
      data: {
        reset: errors.length === 0,
        errors,
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

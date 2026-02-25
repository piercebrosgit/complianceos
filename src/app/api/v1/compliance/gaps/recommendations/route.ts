import { NextResponse } from 'next/server'
import { computeGapsFromSources } from '@/lib/grc/compliance/gap-analyzer'
import { buildPolicyRecommendations } from '@/lib/grc/compliance/recommendation-engine'

export async function GET() {
  try {
    const { gaps } = await computeGapsFromSources()
    const recommendations = await buildPolicyRecommendations(gaps)

    return NextResponse.json({
      data: {
        recommendations,
        total: recommendations.length,
        by_type: {
          activate_draft: recommendations.filter(r => r.type === 'activate_draft').length,
          edit_existing: recommendations.filter(r => r.type === 'edit_existing').length,
          create_new: recommendations.filter(r => r.type === 'create_new').length,
        },
      },
    })
  } catch (err) {
    console.error('Failed to build recommendations:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to build recommendations' },
      { status: 500 }
    )
  }
}

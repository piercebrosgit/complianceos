import { NextResponse } from 'next/server'
import { runEnhancedGapAnalysis } from '@/lib/grc/compliance/gap-analyzer'

/**
 * POST /api/v1/compliance/gaps/analyze
 * Triggers a fresh 3-source gap analysis.
 */
export async function POST() {
  try {
    const result = await runEnhancedGapAnalysis()

    return NextResponse.json({
      data: {
        total_gaps: result.gaps.length,
        remediation_items: result.remediation_items.length,
        gaps_by_source: {
          policy_mapping: result.gaps.filter(g => g.source === 'policy_mapping').length,
          control_assessment: result.gaps.filter(g => g.source === 'control_assessment').length,
          document_analysis: result.gaps.filter(g => g.source === 'document_analysis').length,
        },
        diagnostics: result.diagnostics,
      },
    })
  } catch (err: any) {
    console.error('Gap analysis failed:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

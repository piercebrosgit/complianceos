import { NextRequest, NextResponse } from 'next/server'
import { generatePolicyEdits } from '@/lib/grc/ai/generate-policy-edits'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { documentId, uncoveredRequirements } = body

    if (!documentId) {
      return NextResponse.json({ error: 'documentId is required' }, { status: 400 })
    }

    if (!uncoveredRequirements || !Array.isArray(uncoveredRequirements) || uncoveredRequirements.length === 0) {
      return NextResponse.json({ error: 'uncoveredRequirements array is required' }, { status: 400 })
    }

    const result = await generatePolicyEdits(documentId, uncoveredRequirements)

    return NextResponse.json({ data: result })
  } catch (err) {
    console.error('Generate edits failed:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate edits' },
      { status: 500 }
    )
  }
}

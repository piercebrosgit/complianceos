import { NextRequest, NextResponse } from 'next/server'
import { generateSection } from '@/lib/grc/ai/generate-section'

export async function POST(req: NextRequest) {
  const body = await req.json()

  const {
    documentTitle,
    documentType,
    sectionTitle,
    sectionSummary,
    sectionIndex,
    totalSections,
    priorDefinitions,
    relevantStandards,
    orgContext,
    targetTokens,
  } = body

  if (!documentTitle || !sectionTitle || !orgContext) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  try {
    const content = await generateSection({
      documentTitle,
      documentType: documentType || 'policy',
      sectionTitle,
      sectionSummary: sectionSummary || sectionTitle,
      sectionIndex: sectionIndex || 0,
      totalSections: totalSections || 1,
      priorDefinitions: priorDefinitions || [],
      relevantStandards: relevantStandards || [],
      orgContext,
      targetTokens,
    })

    return NextResponse.json({ content })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

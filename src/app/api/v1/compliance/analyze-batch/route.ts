import { NextRequest, NextResponse } from 'next/server'
import { runBatchDocumentAnalysis } from '@/lib/grc/ai/batch-document-analyzer'

/**
 * POST /api/v1/compliance/analyze-batch
 * Triggers batch analysis of uploaded documents.
 */
export async function POST(req: NextRequest) {
  try {
    const { document_ids } = await req.json()

    if (!document_ids || !Array.isArray(document_ids) || document_ids.length === 0) {
      return NextResponse.json(
        { error: 'document_ids array is required' },
        { status: 400 }
      )
    }

    const result = await runBatchDocumentAnalysis(document_ids)

    return NextResponse.json({ data: result })
  } catch (err: any) {
    console.error('Batch analysis failed:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

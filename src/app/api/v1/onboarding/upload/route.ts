import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * POST /api/v1/onboarding/upload
 * Records document IDs uploaded during onboarding steps in the org profile.
 */
export async function POST(req: NextRequest) {
  try {
    const { step_key, document_id, document_name, document_type } = await req.json()

    if (!step_key || !document_id) {
      return NextResponse.json(
        { error: 'step_key and document_id are required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Get current profile
    const { data: org }: any = await supabase
      .from('organizations' as any)
      .select('onboarding_profile')
      .eq('id', DEFAULT_ORG_ID)
      .single()

    const profile = org?.onboarding_profile || {}
    const uploadedDocumentIds = profile.uploadedDocumentIds || {}
    const stepDocs = uploadedDocumentIds[step_key] || []

    if (!stepDocs.includes(document_id)) {
      stepDocs.push(document_id)
    }

    uploadedDocumentIds[step_key] = stepDocs
    profile.uploadedDocumentIds = uploadedDocumentIds

    const { error }: any = await supabase
      .from('organizations' as any)
      .update({ onboarding_profile: profile })
      .eq('id', DEFAULT_ORG_ID)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      document_id,
      step_key,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

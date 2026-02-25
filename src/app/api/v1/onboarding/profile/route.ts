import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { debugLog } from '@/lib/utils/debug-logger'

const SRC = 'api/onboarding/profile'
const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

export async function GET() {
  debugLog.info(SRC, 'GET — fetching org profile', { orgId: DEFAULT_ORG_ID })
  const supabase = createAdminClient()
  const { data, error }: any = await supabase
    .from('organizations' as any)
    .select('onboarding_profile, onboarding_completed_at, onboarding_step')
    .eq('id', DEFAULT_ORG_ID)
    .single()

  if (error) {
    debugLog.error(SRC, 'GET — failed', { error: error.message, code: error.code })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  debugLog.info(SRC, 'GET — success', {
    hasProfile: !!data?.onboarding_profile,
    completedAt: data?.onboarding_completed_at,
    step: data?.onboarding_step,
  })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  debugLog.separator('ONBOARDING PROFILE POST')
  debugLog.info(SRC, 'POST — start')

  const authClient = await createServerClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) {
    debugLog.error(SRC, 'POST — unauthorized (no user)')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  debugLog.info(SRC, 'POST — authenticated', { userId: user.id, email: user.email })

  const supabase = createAdminClient()
  const body = await req.json()
  const { partial, currentStep, saveControlResponses, controlAssessmentResponses, ...profile } = body

  debugLog.info(SRC, 'POST — request params', {
    partial,
    currentStep,
    saveControlResponses: !!saveControlResponses,
    controlResponseCount: controlAssessmentResponses ? Object.keys(controlAssessmentResponses).length : 0,
    companyName: profile.companyName,
    frameworks: profile.frameworks,
    selectedDomains: profile.selectedDomains,
  })

  // Ensure org exists (upsert)
  const { data: existing, error: lookupErr }: any = await supabase
    .from('organizations' as any)
    .select('id')
    .eq('id', DEFAULT_ORG_ID)
    .single()

  debugLog.info(SRC, 'POST — org lookup', {
    orgExists: !!existing,
    lookupError: lookupErr?.message || null,
  })

  const updatePayload: Record<string, any> = {
    onboarding_profile: profile,
    name: profile.companyName || 'Organization',
  }

  if (currentStep) {
    updatePayload.onboarding_step = currentStep
  }

  if (!partial) {
    updatePayload.onboarding_completed_at = new Date().toISOString()
    debugLog.info(SRC, 'POST — marking onboarding as completed')
  }

  if (existing) {
    debugLog.info(SRC, 'POST — updating org', { orgId: DEFAULT_ORG_ID })
    const { error }: any = await supabase
      .from('organizations' as any)
      .update(updatePayload)
      .eq('id', DEFAULT_ORG_ID)

    if (error) {
      debugLog.error(SRC, 'POST — org update failed', { error: error.message, code: error.code })
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    debugLog.info(SRC, 'POST — org updated successfully')
  } else {
    debugLog.info(SRC, 'POST — inserting new org', { orgId: DEFAULT_ORG_ID })
    const { error }: any = await supabase
      .from('organizations' as any)
      .insert({
        id: DEFAULT_ORG_ID,
        ...updatePayload,
      })

    if (error) {
      debugLog.error(SRC, 'POST — org insert failed', { error: error.message, code: error.code })
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    debugLog.info(SRC, 'POST — org inserted successfully')
  }

  // Ensure user is a member of this org
  const { data: existingMember }: any = await supabase
    .from('organization_members' as any)
    .select('id')
    .eq('user_id', user.id)
    .eq('org_id', DEFAULT_ORG_ID)
    .maybeSingle()

  if (!existingMember) {
    debugLog.info(SRC, 'POST — adding user as org member', { userId: user.id })
    const { error: memberErr }: any = await supabase
      .from('organization_members' as any)
      .insert({
        user_id: user.id,
        org_id: DEFAULT_ORG_ID,
        org_role: 'owner',
      })
    if (memberErr) {
      debugLog.warn(SRC, 'POST — member insert failed (may already exist)', { error: memberErr.message })
    } else {
      debugLog.info(SRC, 'POST — member added successfully')
    }
  } else {
    debugLog.info(SRC, 'POST — user already a member')
  }

  // Save control assessment responses to dedicated table
  if (saveControlResponses && controlAssessmentResponses) {
    const responses = controlAssessmentResponses as Record<string, any>
    const questionIds = Object.keys(responses)
    debugLog.info(SRC, 'POST — saving control assessment responses', { count: questionIds.length })
    let saved = 0
    let failed = 0

    for (const [questionId, response] of Object.entries(responses)) {
      if (response === undefined || response === null) continue

      const parts = questionId.split('_')
      const framework = parts[0]
      const controlRef = parts.slice(1, -1).join('_')

      const { error: upsertErr }: any = await supabase
        .from('control_assessment_responses' as any)
        .upsert(
          {
            org_id: DEFAULT_ORG_ID,
            question_id: questionId,
            framework,
            control_ref: controlRef,
            response: JSON.stringify(response),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'org_id,question_id' }
        )

      if (upsertErr) {
        failed++
        debugLog.warn(SRC, `POST — control response upsert failed: ${questionId}`, {
          error: upsertErr.message,
          code: upsertErr.code,
        })
      } else {
        saved++
      }
    }
    debugLog.info(SRC, 'POST — control responses done', { saved, failed })
  }

  debugLog.info(SRC, 'POST — completed successfully')
  return NextResponse.json({ success: true })
}

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateTrainingContent } from '@/lib/grc/ai/generate-training'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * POST /api/v1/training/generate
 * Generate training course content from a policy domain using AI.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const body = await req.json()

    const { course_id, policy_domain } = body

    if (!course_id || !policy_domain) {
      return NextResponse.json(
        { error: 'course_id and policy_domain are required' },
        { status: 400 }
      )
    }

    // Verify course exists
    const { data: course, error: courseErr }: any = await supabase
      .from('training_courses' as any)
      .select('*')
      .eq('id', course_id)
      .eq('org_id', DEFAULT_ORG_ID)
      .single()

    if (courseErr || !course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // Get policy documents for this domain to use as source material
    const { data: policies }: any = await supabase
      .from('documents')
      .select('id, title, policy_domain')
      .eq('org_id', DEFAULT_ORG_ID)
      .eq('policy_domain', policy_domain)
      .limit(5)

    // Get section content from policies
    let policyContent = ''
    if (policies && policies.length > 0) {
      const { data: sections }: any = await supabase
        .from('section_versions' as any)
        .select('title, markdown')
        .in(
          'document_id',
          policies.map((p: any) => p.id)
        )
        .order('order_index', { ascending: true })
        .limit(20)

      policyContent = (sections ?? [])
        .map((s: any) => `## ${s.title}\n${s.markdown}`)
        .join('\n\n')
    }

    // Generate training content using AI
    const generated = await generateTrainingContent({
      courseTitle: course.title,
      policyDomain: policy_domain,
      policyContent: policyContent || undefined,
    })

    // Insert modules
    for (let i = 0; i < generated.modules.length; i++) {
      const mod = generated.modules[i]

      const { data: insertedModule }: any = await supabase
        .from('training_modules' as any)
        .insert({
          course_id,
          title: mod.title,
          content_html: mod.content_html,
          order_index: i,
        })
        .select()
        .single()

      // Insert quiz if present
      if (insertedModule && mod.quiz_questions && mod.quiz_questions.length > 0) {
        await supabase
          .from('training_quizzes' as any)
          .insert({
            module_id: insertedModule.id,
            questions: mod.quiz_questions,
          })
      }
    }

    // Update course duration based on generated content
    const estimatedDuration = Math.max(15, generated.modules.length * 10)
    await supabase
      .from('training_courses' as any)
      .update({
        duration_minutes: estimatedDuration,
        updated_at: new Date().toISOString(),
      })
      .eq('id', course_id)

    return NextResponse.json({
      data: {
        modules_created: generated.modules.length,
        estimated_duration: estimatedDuration,
      },
    })
  } catch (err: any) {
    console.error('Training generation error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

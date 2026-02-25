import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * GET /api/v1/training/access?token=...
 * Validate token and return course content for trainee.
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(req.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    // Find assignment by token
    const { data: assignment, error: assignErr }: any = await supabase
      .from('training_assignments' as any)
      .select('*')
      .eq('access_token', token)
      .single()

    if (assignErr || !assignment) {
      return NextResponse.json(
        { error: 'Invalid or expired access token.' },
        { status: 404 }
      )
    }

    // Get course
    const { data: course }: any = await supabase
      .from('training_courses' as any)
      .select('id, title, description, passing_score')
      .eq('id', assignment.course_id)
      .single()

    if (!course) {
      return NextResponse.json({ error: 'Course not found.' }, { status: 404 })
    }

    // Get modules with quizzes
    const { data: modules }: any = await supabase
      .from('training_modules' as any)
      .select('id, title, content_html, order_index')
      .eq('course_id', course.id)
      .order('order_index', { ascending: true })

    const moduleIds = (modules ?? []).map((m: any) => m.id)

    // Get quizzes for modules
    let quizzes: any[] = []
    if (moduleIds.length > 0) {
      const { data: quizData }: any = await supabase
        .from('training_quizzes' as any)
        .select('*')
        .in('module_id', moduleIds)

      quizzes = quizData ?? []
    }

    // Get progress
    const { data: progress }: any = await supabase
      .from('training_progress' as any)
      .select('module_id, completed_at, quiz_score')
      .eq('assignment_id', assignment.id)

    // Merge quizzes into modules
    const modulesWithQuizzes = (modules ?? []).map((m: any) => ({
      ...m,
      quiz: quizzes.find((q: any) => q.module_id === m.id) || null,
    }))

    // Update assignment to in_progress if still assigned
    if (assignment.status === 'assigned') {
      await supabase
        .from('training_assignments' as any)
        .update({ status: 'in_progress' })
        .eq('id', assignment.id)
    }

    return NextResponse.json({
      data: {
        course,
        modules: modulesWithQuizzes,
        progress: progress ?? [],
        assignment: {
          id: assignment.id,
          status: assignment.status,
          score: assignment.score,
        },
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * POST /api/v1/training/access
 * Save module completion and quiz answers for a trainee.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const body = await req.json()
    const { token, module_id, quiz_answers } = body

    if (!token || !module_id) {
      return NextResponse.json(
        { error: 'token and module_id are required' },
        { status: 400 }
      )
    }

    // Validate token
    const { data: assignment }: any = await supabase
      .from('training_assignments' as any)
      .select('*')
      .eq('access_token', token)
      .single()

    if (!assignment) {
      return NextResponse.json({ error: 'Invalid token.' }, { status: 404 })
    }

    // Calculate quiz score if answers provided
    let quizScore: number | null = null
    if (quiz_answers && Object.keys(quiz_answers).length > 0) {
      const { data: quiz }: any = await supabase
        .from('training_quizzes' as any)
        .select('questions')
        .eq('module_id', module_id)
        .single()

      if (quiz?.questions) {
        const questions = quiz.questions as Array<{ correct_index: number }>
        let correct = 0
        for (const [idx, answer] of Object.entries(quiz_answers)) {
          if (questions[Number(idx)]?.correct_index === answer) {
            correct++
          }
        }
        quizScore = questions.length > 0
          ? Math.round((correct / questions.length) * 100)
          : 0
      }
    }

    // Upsert progress
    const { error: progressErr }: any = await supabase
      .from('training_progress' as any)
      .upsert(
        {
          assignment_id: assignment.id,
          module_id,
          completed_at: new Date().toISOString(),
          started_at: new Date().toISOString(),
          quiz_score: quizScore,
          quiz_answers: quiz_answers || null,
        },
        { onConflict: 'assignment_id,module_id' }
      )

    if (progressErr) {
      return NextResponse.json({ error: progressErr.message }, { status: 500 })
    }

    // Check if all modules are completed
    const { data: allModules }: any = await supabase
      .from('training_modules' as any)
      .select('id')
      .eq('course_id', assignment.course_id)

    const { data: allProgress }: any = await supabase
      .from('training_progress' as any)
      .select('module_id, quiz_score')
      .eq('assignment_id', assignment.id)
      .not('completed_at', 'is', null)

    const completedIds = new Set((allProgress ?? []).map((p: any) => p.module_id))
    const allCompleted = (allModules ?? []).every((m: any) => completedIds.has(m.id))

    if (allCompleted) {
      // Calculate overall score
      const scores = (allProgress ?? [])
        .filter((p: any) => p.quiz_score != null)
        .map((p: any) => p.quiz_score)
      const avgScore = scores.length > 0
        ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length)
        : 100

      await supabase
        .from('training_assignments' as any)
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          score: avgScore,
        })
        .eq('id', assignment.id)
    }

    return NextResponse.json({ ok: true, quiz_score: quizScore })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

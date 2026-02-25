import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * GET /api/v1/training/courses
 * List all courses or get a specific course with modules.
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    const stats = searchParams.get('stats')

    // Single course with modules
    if (id) {
      const [courseRes, modulesRes] = await Promise.all([
        supabase
          .from('training_courses' as any)
          .select('*')
          .eq('id', id)
          .eq('org_id', DEFAULT_ORG_ID)
          .single(),
        supabase
          .from('training_modules' as any)
          .select('*')
          .eq('course_id', id)
          .order('order_index', { ascending: true }),
      ])

      return NextResponse.json({
        data: {
          course: (courseRes as any).data,
          modules: (modulesRes as any).data ?? [],
        },
      })
    }

    // Stats summary
    if (stats) {
      const [coursesRes, assignmentsRes]: any[] = await Promise.all([
        supabase
          .from('training_courses' as any)
          .select('id, is_active')
          .eq('org_id', DEFAULT_ORG_ID),
        supabase
          .from('training_assignments' as any)
          .select('id, status, score')
          .eq('org_id', DEFAULT_ORG_ID),
      ])

      const courses = coursesRes.data ?? []
      const assignments = assignmentsRes.data ?? []

      const scores = assignments
        .filter((a: any) => a.score != null)
        .map((a: any) => a.score)

      return NextResponse.json({
        stats: {
          total_courses: courses.length,
          active_courses: courses.filter((c: any) => c.is_active).length,
          total_assignments: assignments.length,
          completed_assignments: assignments.filter((a: any) => a.status === 'completed').length,
          overdue_assignments: assignments.filter((a: any) => a.status === 'overdue').length,
          avg_score: scores.length > 0
            ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length)
            : 0,
        },
      })
    }

    // List all courses
    const { data, error }: any = await supabase
      .from('training_courses' as any)
      .select('*')
      .eq('org_id', DEFAULT_ORG_ID)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: data ?? [] })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * POST /api/v1/training/courses
 * Create a new training course.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const body = await req.json()

    const { data, error }: any = await supabase
      .from('training_courses' as any)
      .insert({
        org_id: DEFAULT_ORG_ID,
        title: body.title,
        description: body.description || null,
        policy_domain: body.policy_domain || null,
        content_type: body.policy_domain ? 'generated' : 'uploaded',
        duration_minutes: body.duration_minutes || 30,
        passing_score: body.passing_score || 80,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

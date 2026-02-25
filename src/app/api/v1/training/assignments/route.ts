import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { randomBytes } from 'crypto'

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001'

/**
 * GET /api/v1/training/assignments
 * List assignments, optionally filtered by course_id.
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(req.url)
    const courseId = searchParams.get('course_id')

    // Join with course title for the assignments list page
    let query = supabase
      .from('training_assignments' as any)
      .select('*, training_courses!inner(title)')
      .eq('org_id', DEFAULT_ORG_ID)
      .order('assigned_at', { ascending: false })

    if (courseId) {
      query = query.eq('course_id', courseId)
    }

    const { data, error }: any = await query

    if (error) {
      // Fallback without join if table doesn't support it yet
      const fallback: any = await supabase
        .from('training_assignments' as any)
        .select('*')
        .eq('org_id', DEFAULT_ORG_ID)
        .order('assigned_at', { ascending: false })

      const items = (fallback.data ?? []).map((a: any) => ({
        ...a,
        course_title: 'Unknown',
      }))
      return NextResponse.json({ data: items })
    }

    const items = (data ?? []).map((a: any) => ({
      ...a,
      course_title: a.training_courses?.title ?? 'Unknown',
      training_courses: undefined,
    }))

    return NextResponse.json({ data: items })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

/**
 * POST /api/v1/training/assignments
 * Assign a course to a trainee by email.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createAdminClient()
    const body = await req.json()

    if (!body.course_id || !body.email) {
      return NextResponse.json(
        { error: 'course_id and email are required' },
        { status: 400 }
      )
    }

    const accessToken = randomBytes(32).toString('hex')

    const { data, error }: any = await supabase
      .from('training_assignments' as any)
      .insert({
        org_id: DEFAULT_ORG_ID,
        course_id: body.course_id,
        email: body.email.trim().toLowerCase(),
        access_token: accessToken,
        due_date: body.due_date || null,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // TODO: Send email with access link: /training/take?token=<accessToken>

    return NextResponse.json({ data }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

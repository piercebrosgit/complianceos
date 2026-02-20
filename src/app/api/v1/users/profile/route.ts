import { NextRequest, NextResponse } from 'next/server';
import { updateProfileSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isAppAdmin } from '@/lib/utils/auth-helpers';

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');

    // Fetch profile with joined department name
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*, departments(name)')
      .eq('id', user.id)
      .single();

    if (error) return serverError(error, 'GET /users/profile');

    const appAdmin = await isAppAdmin(supabase, user.id);

    const depts = profile.departments as unknown;
    const deptName = Array.isArray(depts)
      ? (depts[0] as { name: string } | undefined)?.name ?? null
      : (depts as { name: string } | null)?.name ?? null;

    return NextResponse.json({
      data: {
        ...profile,
        department_name: deptName,
        departments: undefined,
        org_id: membership.org_id,
        org_role: membership.role,
        is_app_admin: appAdmin,
      },
    });
  } catch (err) {
    return serverError(err, 'GET /users/profile');
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .update({
        display_name: parsed.data.display_name,
        email: parsed.data.email,
        job_title: parsed.data.job_title ?? null,
        phone_number: parsed.data.phone_number ?? null,
        location: parsed.data.location ?? null,
        bio: parsed.data.bio ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select()
      .single();

    if (error) return serverError(error, 'PATCH /users/profile');

    logger.info('PATCH /users/profile — updated', { userId: user.id });
    return NextResponse.json({ data: profile });
  } catch (err) {
    return serverError(err, 'PATCH /users/profile');
  }
}

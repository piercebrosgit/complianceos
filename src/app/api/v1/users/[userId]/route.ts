import { NextRequest, NextResponse } from 'next/server';
import { adminUpdateProfileSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, notFound, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isOrgAdmin } from '@/lib/utils/auth-helpers';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const { userId } = await params;

    // Verify target user is in same org
    const { data: targetMembership } = await supabase
      .from('org_members')
      .select('org_id, role')
      .eq('user_id', userId)
      .eq('org_id', membership.org_id)
      .single();

    if (!targetMembership) return notFound('User');

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*, departments(name)')
      .eq('id', userId)
      .single();

    if (error) return serverError(error, 'GET /users/[userId]');

    const depts = profile.departments as unknown;
    const deptName = Array.isArray(depts)
      ? (depts[0] as { name: string } | undefined)?.name ?? null
      : (depts as { name: string } | null)?.name ?? null;

    return NextResponse.json({
      data: {
        ...profile,
        department_name: deptName,
        departments: undefined,
        org_role: targetMembership.role,
      },
    });
  } catch (err) {
    return serverError(err, 'GET /users/[userId]');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const { userId } = await params;
    const body = await request.json();
    const parsed = adminUpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Verify target user is in same org
    const { data: targetMembership } = await supabase
      .from('org_members')
      .select('id, role')
      .eq('user_id', userId)
      .eq('org_id', membership.org_id)
      .single();

    if (!targetMembership) return notFound('User');

    // Cannot change owner's role
    if (parsed.data.org_role && targetMembership.role === 'owner') {
      return badRequest('Cannot change the owner role');
    }

    // Update profile fields if department_id provided
    if (parsed.data.department_id !== undefined) {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          department_id: parsed.data.department_id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (profileError) return serverError(profileError, 'PATCH /users/[userId] profile');
    }

    // Update org role if provided
    if (parsed.data.org_role) {
      const { error: roleError } = await supabase
        .from('org_members')
        .update({ role: parsed.data.org_role })
        .eq('id', targetMembership.id);

      if (roleError) return serverError(roleError, 'PATCH /users/[userId] role');
    }

    logger.info('PATCH /users/[userId] — admin updated user', { targetUserId: userId, by: user.id });
    return NextResponse.json({ data: { success: true } });
  } catch (err) {
    return serverError(err, 'PATCH /users/[userId]');
  }
}

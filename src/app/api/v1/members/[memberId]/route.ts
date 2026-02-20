import { NextRequest, NextResponse } from 'next/server';
import { updateMemberRoleSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, notFound, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isOrgAdmin } from '@/lib/utils/auth-helpers';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ memberId: string }> }
) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const { memberId } = await params;
    const body = await request.json();
    const parsed = updateMemberRoleSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Get the target member
    const { data: target } = await supabase
      .from('org_members')
      .select('id, user_id, role')
      .eq('id', memberId)
      .eq('org_id', membership.org_id)
      .single();

    if (!target) return notFound('Member');

    // Cannot change owner role
    if (target.role === 'owner') {
      return badRequest('Cannot change the owner role');
    }

    const { error } = await supabase
      .from('org_members')
      .update({ role: parsed.data.role })
      .eq('id', memberId);

    if (error) return serverError(error, 'PATCH /members/[memberId]');

    logger.info('PATCH /members/[memberId] — role changed', {
      memberId,
      newRole: parsed.data.role,
      by: user.id,
    });
    return NextResponse.json({ data: { success: true } });
  } catch (err) {
    return serverError(err, 'PATCH /members/[memberId]');
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ memberId: string }> }
) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const { memberId } = await params;

    // Get the target member
    const { data: target } = await supabase
      .from('org_members')
      .select('id, user_id, role')
      .eq('id', memberId)
      .eq('org_id', membership.org_id)
      .single();

    if (!target) return notFound('Member');

    // Cannot remove owner
    if (target.role === 'owner') {
      return badRequest('Cannot remove the organization owner');
    }

    // Cannot remove yourself
    if (target.user_id === user.id) {
      return badRequest('Cannot remove yourself');
    }

    const { error } = await supabase
      .from('org_members')
      .delete()
      .eq('id', memberId);

    if (error) return serverError(error, 'DELETE /members/[memberId]');

    logger.info('DELETE /members/[memberId] — member removed', {
      memberId,
      removedUserId: target.user_id,
      by: user.id,
    });
    return NextResponse.json({ data: { success: true } });
  } catch (err) {
    return serverError(err, 'DELETE /members/[memberId]');
  }
}

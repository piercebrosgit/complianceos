import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, notFound, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isOrgAdmin } from '@/lib/utils/auth-helpers';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ invitationId: string }> }
) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const { invitationId } = await params;

    // Verify invitation belongs to this org
    const { data: invitation } = await supabase
      .from('invitations')
      .select('id')
      .eq('id', invitationId)
      .eq('org_id', membership.org_id)
      .single();

    if (!invitation) return notFound('Invitation');

    const { error } = await supabase
      .from('invitations')
      .delete()
      .eq('id', invitationId);

    if (error) return serverError(error, 'DELETE /invitations/[invitationId]');

    logger.info('DELETE /invitations/[invitationId] — cancelled', {
      invitationId,
      by: user.id,
    });
    return NextResponse.json({ data: { success: true } });
  } catch (err) {
    return serverError(err, 'DELETE /invitations/[invitationId]');
  }
}

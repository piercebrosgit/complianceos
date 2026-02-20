import { NextRequest, NextResponse } from 'next/server';
import { invitationSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, conflict, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isOrgAdmin } from '@/lib/utils/auth-helpers';

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const { data: invitations, error } = await supabase
      .from('invitations')
      .select('*, profiles!invitations_invited_by_fkey(display_name)')
      .eq('org_id', membership.org_id)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (error) return serverError(error, 'GET /invitations');

    // Flatten inviter name
    const flattened = (invitations ?? []).map((inv) => {
      const inviter = inv.profiles as unknown as { display_name: string } | null;
      return {
        id: inv.id,
        org_id: inv.org_id,
        email: inv.email,
        role: inv.role,
        token: inv.token,
        invited_by: inv.invited_by,
        inviter_display_name: inviter?.display_name ?? null,
        expires_at: inv.expires_at,
        created_at: inv.created_at,
      };
    });

    return NextResponse.json({ data: flattened });
  } catch (err) {
    return serverError(err, 'GET /invitations');
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const body = await request.json();
    const parsed = invitationSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Check for existing member with same email
    const { data: existingMember } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', parsed.data.email)
      .single();

    if (existingMember) {
      const { data: alreadyMember } = await supabase
        .from('org_members')
        .select('id')
        .eq('user_id', existingMember.id)
        .eq('org_id', membership.org_id)
        .single();

      if (alreadyMember) {
        return conflict('This user is already a member of the organization');
      }
    }

    // Check for existing pending invitation
    const { data: existingInvite } = await supabase
      .from('invitations')
      .select('id')
      .eq('org_id', membership.org_id)
      .eq('email', parsed.data.email)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (existingInvite) {
      return conflict('A pending invitation already exists for this email');
    }

    // Generate token
    const tokenBytes = new Uint8Array(32);
    crypto.getRandomValues(tokenBytes);
    const token = Array.from(tokenBytes).map(b => b.toString(16).padStart(2, '0')).join('');

    const { data: invitation, error } = await supabase
      .from('invitations')
      .insert({
        org_id: membership.org_id,
        email: parsed.data.email,
        role: parsed.data.role,
        token,
        invited_by: user.id,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select()
      .single();

    if (error) return serverError(error, 'POST /invitations');

    logger.info('POST /invitations — created', { invitationId: invitation.id, email: parsed.data.email });
    return NextResponse.json({ data: invitation }, { status: 201 });
  } catch (err) {
    return serverError(err, 'POST /invitations');
  }
}

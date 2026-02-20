import { NextResponse } from 'next/server';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership } from '@/lib/utils/auth-helpers';

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');

    const { data: members, error } = await supabase
      .from('org_members')
      .select('id, org_id, user_id, role, created_at, profiles(display_name, avatar_url, email, job_title, department_id, departments(name))')
      .eq('org_id', membership.org_id)
      .order('created_at', { ascending: true });

    if (error) return serverError(error, 'GET /members');

    // Flatten the joined profile data
    const flattened = (members ?? []).map((m) => {
      const p = m.profiles as unknown as {
        display_name: string;
        avatar_url: string | null;
        email: string | null;
        job_title: string | null;
        department_id: string | null;
        departments: { name: string } | null;
      } | null;

      return {
        id: m.id,
        org_id: m.org_id,
        user_id: m.user_id,
        role: m.role,
        created_at: m.created_at,
        display_name: p?.display_name ?? 'Unknown',
        avatar_url: p?.avatar_url ?? null,
        email: p?.email ?? null,
        job_title: p?.job_title ?? null,
        department_name: p?.departments?.name ?? null,
      };
    });

    return NextResponse.json({ data: flattened });
  } catch (err) {
    return serverError(err, 'GET /members');
  }
}

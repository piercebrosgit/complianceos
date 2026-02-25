import { NextRequest, NextResponse } from 'next/server';
import { updateProfileSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isAppAdmin } from '@/lib/utils/auth-helpers';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    // Use admin client for reads that may be blocked by RLS on views
    const adminClient = createAdminClient();

    const membership = await getUserMembership(adminClient as any, user.id);

    // Fetch profile (via profiles view over users table)
    let { data: profileRaw } = await adminClient
      .from('profiles' as any)
      .select('*')
      .eq('id', user.id)
      .single();
    let profile = profileRaw as any;

    // If no profile row exists, create one from auth user data
    if (!profile) {
      const { data: created } = await adminClient
        .from('users' as any)
        .upsert({
          id: user.id,
          email: user.email,
          display_name: user.user_metadata?.display_name || user.email?.split('@')[0] || 'User',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'id' })
        .select()
        .single();
      profile = created as any;
    }

    // Check app admin status via SYSTEM_ADMIN_EMAILS env var
    const systemAdminEmails = (process.env.SYSTEM_ADMIN_EMAILS || '')
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(Boolean);
    const appAdmin = !!user.email && systemAdminEmails.includes(user.email.toLowerCase());

    return NextResponse.json({
      data: {
        id: profile?.id ?? user.id,
        display_name: profile?.display_name ?? user.email?.split('@')[0] ?? 'User',
        email: profile?.email ?? user.email ?? null,
        avatar_url: profile?.avatar_url ?? null,
        job_title: profile?.job_title ?? null,
        phone_number: profile?.phone_number ?? null,
        location: profile?.location ?? null,
        bio: profile?.bio ?? null,
        department_id: profile?.department_id ?? null,
        department_name: null,
        org_id: membership?.org_id ?? null,
        org_role: membership?.role ?? 'viewer',
        is_app_admin: appAdmin,
        created_at: profile?.created_at ?? new Date().toISOString(),
        updated_at: profile?.updated_at ?? new Date().toISOString(),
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
      .from('profiles' as any)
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

import { NextRequest, NextResponse } from 'next/server';
import { updateOrganizationSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';
import { getAuthenticatedUser, getUserMembership, isOrgAdmin, isAppAdmin } from '@/lib/utils/auth-helpers';

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');

    const { data: org, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', membership.org_id)
      .single();

    if (error) return serverError(error, 'GET /organizations');

    return NextResponse.json({ data: org });
  } catch (err) {
    return serverError(err, 'GET /organizations');
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { supabase, user } = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const membership = await getUserMembership(supabase, user.id);
    if (!membership) return badRequest('No organization found');
    if (!isOrgAdmin(membership.role)) return unauthorized('Admin access required');

    const body = await request.json();
    const parsed = updateOrganizationSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Validation failed', parsed.error.flatten());
    }

    // Tier changes require app admin
    if ('tier' in body) {
      const appAdmin = await isAppAdmin(supabase, user.id);
      if (!appAdmin) return unauthorized('App admin required to change tier');
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
    if (parsed.data.industry !== undefined) updatePayload.industry = parsed.data.industry;
    if (parsed.data.country !== undefined) updatePayload.country = parsed.data.country;
    if (parsed.data.employee_count !== undefined) updatePayload.employee_count = parsed.data.employee_count;
    if (parsed.data.settings !== undefined) updatePayload.settings = parsed.data.settings;

    const { data: org, error } = await supabase
      .from('organizations')
      .update(updatePayload)
      .eq('id', membership.org_id)
      .select()
      .single();

    if (error) return serverError(error, 'PATCH /organizations');

    logger.info('PATCH /organizations — updated', { orgId: membership.org_id, by: user.id });
    return NextResponse.json({ data: org });
  } catch (err) {
    return serverError(err, 'PATCH /organizations');
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createProjectSchema } from '@/lib/schemas';
import { logger } from '@/lib/utils/logger';
import { unauthorized, badRequest, serverError } from '@/lib/utils/api-errors';

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return unauthorized();

  const { data, error } = await supabase
    .from('projects')
    .select('*, documents(count)')
    .order('updated_at', { ascending: false });

  if (error) {
    logger.error('Projects GET: database error', { message: error.message, code: error.code });
    return serverError(error, "Projects GET failed");
  }

  logger.info('Projects GET: fetched projects', { count: data?.length ?? 0 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return unauthorized();

  const body = await request.json();
  logger.info('Projects POST: request received', { body });

  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    logger.warn('Projects POST: validation failed', {
      received: body,
      details: parsed.error.flatten(),
    });
    return badRequest('Validation failed', parsed.error.flatten());
  }

  const { data: membership } = await supabase
    .from('org_members')
    .select('org_id')
    .eq('user_id', user.id)
    .limit(1)
    .single();

  if (!membership) {
    logger.warn('Projects POST: no organization found', { userId: user.id });
    return badRequest('No organization found');
  }

  const { data, error } = await supabase
    .from('projects')
    .insert({
      ...parsed.data,
      org_id: membership.org_id,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    logger.error('Projects POST: database error', {
      message: error.message,
      code: error.code,
    });
    return serverError(error, "Projects POST failed");
  }

  logger.info('Projects POST: project created', {
    projectId: data?.id,
    name: data?.name,
  });
  return NextResponse.json({ data }, { status: 201 });
}

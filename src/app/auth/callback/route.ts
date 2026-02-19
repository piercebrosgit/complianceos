import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { logger } from '@/lib/utils/logger';

function sanitizeRedirectPath(path: string): string {
  // Must start with exactly one `/` and not contain protocol-relative patterns
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return '/dashboard';
  }
  // Strip any authority component that could redirect off-site
  try {
    const url = new URL(path, 'http://localhost');
    if (url.hostname !== 'localhost') return '/dashboard';
  } catch {
    return '/dashboard';
  }
  return path;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = sanitizeRedirectPath(searchParams.get('next') ?? '/dashboard');

  if (code) {
    const supabase = await createServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    logger.error('Auth callback: exchangeCodeForSession failed', { source: 'auth', error: error.message });
  }

  // Return to login with error
  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`);
}

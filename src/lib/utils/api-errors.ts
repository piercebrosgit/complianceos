import { NextResponse } from 'next/server';
import { logger } from '@/lib/utils/logger';

/**
 * Shared API error response utility.
 * Returns properly formatted NextResponse objects with consistent structure.
 */

export function unauthorized(message = 'Unauthorized') {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status: 400 }
  );
}

export function notFound(resource = 'Resource') {
  return NextResponse.json({ error: `${resource} not found` }, { status: 404 });
}

export function conflict(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

export function serverError(err: unknown, context?: string) {
  // Handle plain Error, Supabase PostgrestError (has .message but isn't Error), and unknowns
  const message =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Internal server error';
  if (context) {
    logger.error(context, { error: message });
  }
  return NextResponse.json({ error: message }, { status: 500 });
}

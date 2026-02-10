import { vi } from 'vitest';

// Reusable UUIDs for tests
export const UUID1 = '123e4567-e89b-12d3-a456-426614174000';
export const UUID2 = '223e4567-e89b-12d3-a456-426614174000';
export const UUID3 = '553e4567-e89b-12d3-a456-426614174000';
export const ORG_ID = '333e4567-e89b-12d3-a456-426614174000';
export const USER_ID = '444e4567-e89b-12d3-a456-426614174000';

export const mockUser = { id: USER_ID, email: 'test@example.com' };

/**
 * Creates a chainable mock that mimics Supabase's PostgREST query builder.
 * All chain methods return the chain. The chain is thenable (awaitable) and
 * resolves to the configured result.
 */
export function mockChain(result: { data?: unknown; error?: unknown } = {}) {
  const resolved = { data: result.data ?? null, error: result.error ?? null };
  const chain: Record<string, ReturnType<typeof vi.fn>> = {};

  // Make the chain thenable so `await chain.select(...).eq(...)` works
  (chain as Record<string, unknown>).then = (
    resolve: (v: unknown) => unknown,
    reject?: (r: unknown) => unknown,
  ) => Promise.resolve(resolved).then(resolve, reject);

  // All query-builder methods return the chain itself
  const methods = [
    'select', 'insert', 'update', 'delete', 'upsert',
    'eq', 'neq', 'gt', 'lt', 'gte', 'lte', 'in', 'or', 'not', 'is',
    'order', 'limit', 'range', 'single', 'maybeSingle',
  ];

  for (const method of methods) {
    chain[method] = vi.fn().mockReturnValue(chain);
  }

  return chain;
}

/**
 * Creates a mock Supabase client.
 * @param user - The authenticated user (null for unauthenticated)
 * @param fromSequence - Ordered results for each successive `supabase.from()` call.
 *   Once exhausted, further calls return an empty chain (data: null, error: null).
 */
export function createMockSupabase(
  user: object | null,
  fromSequence: Array<{ data?: unknown; error?: unknown }> = [],
) {
  const fromMock = vi.fn();

  for (const result of fromSequence) {
    fromMock.mockReturnValueOnce(mockChain(result));
  }
  // Default fallback for any extra from() calls
  fromMock.mockReturnValue(mockChain());

  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
    from: fromMock,
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn().mockResolvedValue({ error: null }),
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://storage.example.com/signed-url' },
        }),
        remove: vi.fn().mockResolvedValue({ error: null }),
      }),
    },
  };
}

/**
 * Constructs a minimal Request object with nextUrl property for testing
 * Next.js route handlers that use request.nextUrl.searchParams.
 */
export function makeRequest(path: string, init?: RequestInit) {
  const url = `http://localhost${path}`;
  const req = new Request(url, init) as Request & { nextUrl: URL };
  req.nextUrl = new URL(url);
  return req;
}

/**
 * Creates a params promise, mimicking Next.js 15 async params.
 */
export function makeParams<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

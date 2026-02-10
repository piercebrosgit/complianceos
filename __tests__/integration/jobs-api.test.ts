import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, makeParams, mockUser, UUID1, UUID2, ORG_ID, USER_ID } from './helpers';

// Mock dependencies
const { createServerClient } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));

const { mockInngestSend } = vi.hoisted(() => ({
  mockInngestSend: vi.fn(),
}));
vi.mock('@/inngest/client', () => ({
  inngest: { send: mockInngestSend },
}));

// Import route handlers
import { GET as listJobs, POST as createJob } from '@/app/api/v1/jobs/route';
import { GET as getJob, POST as jobAction } from '@/app/api/v1/jobs/[jobId]/route';

describe('GET /api/v1/jobs', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest('/api/v1/jobs');
    const response = await listJobs(request as never);
    expect(response.status).toBe(401);
  });

  it('returns jobs list', async () => {
    const jobs = [
      { id: UUID1, status: 'completed', kind: 'plan' },
      { id: UUID2, status: 'running', kind: 'generate' },
    ];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: jobs }]),
    );

    const request = makeRequest('/api/v1/jobs');
    const response = await listJobs(request as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(jobs);
  });

  it('filters by document_id query param', async () => {
    const jobs = [{ id: UUID1, document_id: UUID2, status: 'completed' }];
    const sb = createMockSupabase(mockUser, [{ data: jobs }]);
    createServerClient.mockResolvedValue(sb);

    const request = makeRequest(`/api/v1/jobs?document_id=${UUID2}`);
    const response = await listJobs(request as never);
    expect(response.status).toBe(200);

    // Verify .eq was called to filter
    const chain = sb.from.mock.results[0].value;
    expect(chain.eq).toHaveBeenCalledWith('document_id', UUID2);
  });

  it('filters by job_id query param', async () => {
    const jobs = [{ id: UUID1, status: 'completed' }];
    const sb = createMockSupabase(mockUser, [{ data: jobs }]);
    createServerClient.mockResolvedValue(sb);

    const request = makeRequest(`/api/v1/jobs?job_id=${UUID1}`);
    const response = await listJobs(request as never);
    expect(response.status).toBe(200);

    const chain = sb.from.mock.results[0].value;
    expect(chain.eq).toHaveBeenCalledWith('id', UUID1);
  });
});

describe('POST /api/v1/jobs', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, kind: 'plan' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createJob(request as never);
    expect(response.status).toBe(401);
  });

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify({ document_id: 'not-a-uuid', kind: 'invalid' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createJob(request as never);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Validation failed');
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null }, // document lookup
      ]),
    );

    const request = makeRequest('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, kind: 'plan' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createJob(request as never);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Document not found');
  });

  it('returns 409 when active job exists', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, org_id: ORG_ID } }, // document lookup
        { data: [{ id: UUID2 }] },                // active jobs check
      ]),
    );

    const request = makeRequest('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, kind: 'plan' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createJob(request as never);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('Document already has an active job');
  });

  it('creates job and triggers Inngest event', async () => {
    const job = { id: UUID2, document_id: UUID1, kind: 'plan', status: 'pending' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, org_id: ORG_ID } }, // document lookup
        { data: [] },                              // active jobs check (none)
        { data: job },                             // job insert
      ]),
    );

    const request = makeRequest('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, kind: 'plan' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createJob(request as never);
    expect(response.status).toBe(201);

    const body = await response.json();
    expect(body.data).toEqual(job);

    // Verify Inngest was triggered with correct event
    expect(mockInngestSend).toHaveBeenCalledWith({
      name: 'document/plan.requested',
      data: {
        documentId: UUID1,
        jobId: UUID2,
        orgId: ORG_ID,
        userId: USER_ID,
      },
    });
  });

  it('triggers correct Inngest event for generate kind', async () => {
    const job = { id: UUID2, document_id: UUID1, kind: 'generate', status: 'pending' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, org_id: ORG_ID } },
        { data: [] },
        { data: job },
      ]),
    );

    const request = makeRequest('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, kind: 'generate' }),
      headers: { 'Content-Type': 'application/json' },
    });
    await createJob(request as never);

    expect(mockInngestSend).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'document/generate.requested' }),
    );
  });
});

describe('GET /api/v1/jobs/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/jobs/${UUID1}`);
    const response = await getJob(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 404 when job not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null, error: { code: 'PGRST116' } },
      ]),
    );

    const request = makeRequest(`/api/v1/jobs/${UUID1}`);
    const response = await getJob(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('returns job with progress summary', async () => {
    const job = {
      id: UUID1,
      status: 'running',
      kind: 'generate',
      job_steps: [
        { status: 'completed' },
        { status: 'completed' },
        { status: 'running' },
        { status: 'pending' },
      ],
    };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: job }]),
    );

    const request = makeRequest(`/api/v1/jobs/${UUID1}`);
    const response = await getJob(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.data.progress_summary).toEqual({
      total_steps: 4,
      completed_steps: 2,
      failed_steps: 0,
      running_steps: 1,
      percent_complete: 50,
    });
  });
});

describe('POST /api/v1/jobs/:id (cancel)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/jobs/${UUID1}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await jobAction(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 400 for invalid action', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/jobs/${UUID1}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'restart' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await jobAction(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(400);
  });

  it('returns 404 when job not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null },
      ]),
    );

    const request = makeRequest(`/api/v1/jobs/${UUID1}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await jobAction(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('returns 409 when job is not cancellable', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, status: 'completed' } },
      ]),
    );

    const request = makeRequest(`/api/v1/jobs/${UUID1}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await jobAction(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(409);
    expect((await response.json()).error).toContain('Cannot cancel');
  });

  it('cancels a running job', async () => {
    const cancelledJob = { id: UUID1, status: 'cancelled' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, status: 'running' } }, // existing job check
        { data: cancelledJob },                       // update to cancelled
        {},                                            // job_steps update
      ]),
    );

    const request = makeRequest(`/api/v1/jobs/${UUID1}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await jobAction(request as never, makeParams({ jobId: UUID1 }));
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.data.status).toBe('cancelled');
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, makeParams, mockUser, UUID1, UUID2, ORG_ID } from './helpers';

const { createServerClient } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));

import {
  GET as listFacts,
  POST as createFact,
  PATCH as updateFact,
  DELETE as deleteFact,
} from '@/app/api/v1/documents/[documentId]/facts/route';

import {
  GET as listSources,
  POST as createSource,
  DELETE as deleteSource,
} from '@/app/api/v1/sources/route';

/* ====================== FACTS ====================== */

describe('GET /api/v1/documents/:id/facts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`);
    const response = await listFacts(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`);
    const response = await listFacts(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('returns facts list', async () => {
    const facts = [{ id: UUID2, key: 'company', value: 'Acme' }];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1 } }, // document check
        { data: facts },         // facts query
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`);
    const response = await listFacts(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(facts);
  });
});

describe('POST /api/v1/documents/:id/facts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'POST',
      body: JSON.stringify({ key: '', value: '' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
  });

  it('creates fact and returns 201', async () => {
    const fact = { id: UUID2, key: 'company', value: 'Acme Corp', data_type: 'text' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, org_id: ORG_ID } }, // document check
        { data: fact },                            // insert
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'POST',
      body: JSON.stringify({ key: 'company', value: 'Acme Corp', data_type: 'text' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data).toEqual(fact);
  });
});

describe('PATCH /api/v1/documents/:id/facts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'PATCH',
      body: JSON.stringify({ fact_id: 'not-uuid' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
  });

  it('returns 404 when fact not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'PATCH',
      body: JSON.stringify({ fact_id: UUID2, value: 'Updated' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('updates fact successfully', async () => {
    const updated = { id: UUID2, key: 'company', value: 'Updated Corp' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID2 } }, // existing check
        { data: updated },       // update result
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'PATCH',
      body: JSON.stringify({ fact_id: UUID2, value: 'Updated Corp' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.value).toBe('Updated Corp');
  });
});

describe('DELETE /api/v1/documents/:id/facts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 when fact not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'DELETE',
      body: JSON.stringify({ fact_id: UUID2 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await deleteFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('deletes fact and returns confirmation', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID2 } }, // existing check
        {},                       // delete
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/facts`, {
      method: 'DELETE',
      body: JSON.stringify({ fact_id: UUID2 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await deleteFact(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.deleted).toBe(true);
  });
});

/* ====================== SOURCES ====================== */

describe('GET /api/v1/sources', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest('/api/v1/sources?document_id=' + UUID1);
    const response = await listSources(request as never);
    expect(response.status).toBe(401);
  });

  it('returns 400 when no document_id or project_id param', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/sources');
    const response = await listSources(request as never);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain('required');
  });

  it('returns sources filtered by document_id', async () => {
    const sources = [{ id: UUID2, file_name: 'report.pdf', file_type: 'pdf' }];
    const sb = createMockSupabase(mockUser, [{ data: sources }]);
    createServerClient.mockResolvedValue(sb);

    const request = makeRequest(`/api/v1/sources?document_id=${UUID1}`);
    const response = await listSources(request as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(sources);
  });
});

describe('POST /api/v1/sources', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/sources', {
      method: 'POST',
      body: JSON.stringify({ type: 'invalid' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createSource(request as never);
    expect(response.status).toBe(400);
  });

  it('creates URL source', async () => {
    const source = { id: UUID2, file_name: 'https://example.com', file_type: 'url' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } }, // org_members
        { data: source },              // insert
      ]),
    );

    const request = makeRequest('/api/v1/sources', {
      method: 'POST',
      body: JSON.stringify({
        type: 'url',
        url: 'https://example.com',
        document_id: UUID1,
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createSource(request as never);
    expect(response.status).toBe(201);
  });

  it('creates file source', async () => {
    const source = { id: UUID2, file_name: 'report.pdf', file_type: 'application/pdf' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },
        { data: source },
      ]),
    );

    const request = makeRequest('/api/v1/sources', {
      method: 'POST',
      body: JSON.stringify({
        type: 'file',
        file_name: 'report.pdf',
        file_type: 'application/pdf',
        file_size_bytes: 1024,
        storage_path: 'uploads/report.pdf',
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createSource(request as never);
    expect(response.status).toBe(201);
  });
});

describe('DELETE /api/v1/sources', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 when source not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest('/api/v1/sources', {
      method: 'DELETE',
      body: JSON.stringify({ source_id: UUID2 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await deleteSource(request as never);
    expect(response.status).toBe(404);
  });

  it('deletes source and associated chunks', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID2, storage_path: 'uploads/file.pdf', file_type: 'pdf' } }, // existing check
        {},  // source_chunks delete
        {},  // source_documents delete
      ]),
    );

    const request = makeRequest('/api/v1/sources', {
      method: 'DELETE',
      body: JSON.stringify({ source_id: UUID2 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await deleteSource(request as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.deleted).toBe(true);
  });
});

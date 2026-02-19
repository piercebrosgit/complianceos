import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, makeParams, mockUser, UUID1, UUID2, ORG_ID } from './helpers';

// Mock dependencies before importing route handlers
const { createServerClient } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));

// Import route handlers
import { GET as listDocs, POST as createDoc } from '@/app/api/v1/documents/route';
import {
  GET as getDoc,
  PATCH as updateDoc,
  DELETE as deleteDoc,
} from '@/app/api/v1/documents/[documentId]/route';

describe('GET /api/v1/documents', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const response = await listDocs(makeRequest('/api/v1/documents') as never);
    expect(response.status).toBe(401);
    expect((await response.json()).error).toBe('Unauthorized');
  });

  it('returns list of documents', async () => {
    const docs = [
      { id: UUID1, title: 'Doc 1', status: 'draft' },
      { id: UUID2, title: 'Doc 2', status: 'complete' },
    ];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: docs }]),
    );

    const response = await listDocs(makeRequest('/api/v1/documents') as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(docs);
  });

  it('returns 500 on database error', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ error: { message: 'DB error' } }]),
    );

    const response = await listDocs(makeRequest('/api/v1/documents') as never);
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Internal server error');
  });
});

describe('POST /api/v1/documents', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest('/api/v1/documents', {
      method: 'POST',
      body: JSON.stringify({ title: 'Test', doc_type: 'prd' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createDoc(request as never);
    expect(response.status).toBe(401);
  });

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/documents', {
      method: 'POST',
      body: JSON.stringify({ title: '' }), // missing doc_type, empty title
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createDoc(request as never);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Validation failed');
  });

  it('returns 400 when no org found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null }, // org_members returns nothing
      ]),
    );

    const request = makeRequest('/api/v1/documents', {
      method: 'POST',
      body: JSON.stringify({ title: 'New Doc', doc_type: 'prd' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createDoc(request as never);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('No organization found');
  });

  it('creates document and returns 201', async () => {
    const newDoc = { id: UUID1, title: 'New Doc', doc_type: 'prd', status: 'draft' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } }, // org_members
        { data: newDoc },             // documents insert
      ]),
    );

    const request = makeRequest('/api/v1/documents', {
      method: 'POST',
      body: JSON.stringify({ title: 'New Doc', doc_type: 'prd' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createDoc(request as never);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data).toEqual(newDoc);
  });
});

describe('GET /api/v1/documents/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/documents/${UUID1}`);
    const response = await getDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null, error: { code: 'PGRST116', message: 'Not found' } }, // document lookup
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}`);
    const response = await getDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('returns document with sections, facts, and dso', async () => {
    const doc = { id: UUID1, title: 'My Doc', status: 'draft' };
    const sections = [{ id: UUID2, title: 'Intro', depth: 0 }];
    const facts = [{ id: UUID2, key: 'company', value: 'Acme' }];
    const dso = { id: UUID2, glossary: {}, entities: {} };

    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: doc },      // documents lookup
        { data: sections }, // document_sections
        { data: facts },    // document_facts
        { data: dso },      // document_state_objects
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}`);
    const response = await getDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.document.id).toBe(UUID1);
    expect(body.data.sections).toEqual(sections);
    expect(body.data.facts).toEqual(facts);
    expect(body.data.dso).toEqual(dso);
  });
});

describe('PATCH /api/v1/documents/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/documents/${UUID1}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Updated' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/documents/${UUID1}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'invalid_status' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null }, // existing document lookup
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Updated Title' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('updates document successfully', async () => {
    const updated = { id: UUID1, title: 'Updated Title', status: 'draft' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1 } }, // existing check
        { data: updated },       // update result
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Updated Title' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.title).toBe('Updated Title');
  });
});

describe('DELETE /api/v1/documents/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/documents/${UUID1}`);
    const response = await deleteDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null }, // existing check
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}`);
    const response = await deleteDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('deletes document and related data', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1 } },   // existing check
        {},                         // section_versions delete
        {},                         // document_sections delete
        {},                         // document_facts delete
        {},                         // document_state_objects delete
        {},                         // document_versions delete
        {},                         // document_locks delete
        {},                         // source_documents delete
        { data: [{ id: UUID2 }] },  // jobs select
        {},                         // job_steps delete
        {},                         // jobs delete
        {},                         // notifications delete
        {},                         // documents delete
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}`);
    const response = await deleteDoc(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.deleted).toBe(true);
    expect(body.data.id).toBe(UUID1);
  });
});

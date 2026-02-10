import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, makeParams, mockUser, UUID1, UUID2, UUID3, ORG_ID } from './helpers';

const { createServerClient } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));

import { GET as listSections, POST as createSection, PUT as reorderSections } from '@/app/api/v1/documents/[documentId]/sections/route';
import {
  GET as getSection,
  PATCH as updateSection,
  DELETE as deleteSection,
} from '@/app/api/v1/documents/[documentId]/sections/[sectionId]/route';

describe('GET /api/v1/documents/:id/sections', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`);
    const response = await listSections(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(401);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`);
    const response = await listSections(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('returns sections list', async () => {
    const sections = [
      { id: UUID2, title: 'Intro', depth: 0, order_index: 0 },
      { id: UUID3, title: 'Body', depth: 0, order_index: 1 },
    ];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1 } }, // document check
        { data: sections },       // sections query
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`);
    const response = await listSections(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(sections);
  });
});

describe('POST /api/v1/documents/:id/sections', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`, {
      method: 'POST',
      body: JSON.stringify({ title: '', depth: -1 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createSection(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`, {
      method: 'POST',
      body: JSON.stringify({ title: 'New Section', depth: 0, order_index: 0 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createSection(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('creates section and returns 201', async () => {
    const newSection = { id: UUID2, title: 'New Section', depth: 0, order_index: 0 };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, org_id: ORG_ID } }, // document check
        { data: newSection },                      // insert
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`, {
      method: 'POST',
      body: JSON.stringify({ title: 'New Section', depth: 0, order_index: 0 }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createSection(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data).toEqual(newSection);
  });
});

describe('GET /api/v1/documents/:id/sections/:sectionId', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 when section not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null, error: { code: 'PGRST116' } },
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`);
    const response = await getSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(404);
  });

  it('returns section with version history', async () => {
    const section = { id: UUID2, title: 'Intro', depth: 0 };
    const versions = [{ id: UUID3, version_number: 1, edit_source: 'ai' }];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: section },  // section query
        { data: versions }, // versions query
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`);
    const response = await getSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.id).toBe(UUID2);
    expect(body.data.version_history).toEqual(versions);
  });
});

describe('PATCH /api/v1/documents/:id/sections/:sectionId', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`, {
      method: 'PATCH',
      body: JSON.stringify({ order_index: -5 }), // negative not allowed
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(400);
  });

  it('returns 404 when section not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Updated Title' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(404);
  });

  it('updates section successfully', async () => {
    const updated = { id: UUID2, title: 'Updated Title', depth: 0 };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID2 } }, // existing check
        { data: updated },       // update result
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Updated Title' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.title).toBe('Updated Title');
  });
});

describe('DELETE /api/v1/documents/:id/sections/:sectionId', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 when section not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`);
    const response = await deleteSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(404);
  });

  it('deletes section and returns confirmation', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID2 } }, // existing check
        {},                       // section_versions delete
        {},                       // unlink children
        {},                       // section delete
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections/${UUID2}`);
    const response = await deleteSection(
      request as never,
      makeParams({ documentId: UUID1, sectionId: UUID2 }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.deleted).toBe(true);
    expect(body.data.id).toBe(UUID2);
  });
});

describe('PUT /api/v1/documents/:id/sections (reorder)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`, {
      method: 'PUT',
      body: JSON.stringify({ sections: 'invalid' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await reorderSections(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`, {
      method: 'PUT',
      body: JSON.stringify({
        sections: [{ id: UUID2, order_index: 0 }, { id: UUID3, order_index: 1 }],
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await reorderSections(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
  });

  it('reorders sections successfully', async () => {
    const reordered = [
      { id: UUID3, title: 'B', order_index: 0 },
      { id: UUID2, title: 'A', order_index: 1 },
    ];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1 } }, // document check
        {},                       // update section 1
        {},                       // update section 2
        { data: reordered },     // fetch updated sections
      ]),
    );

    const request = makeRequest(`/api/v1/documents/${UUID1}/sections`, {
      method: 'PUT',
      body: JSON.stringify({
        sections: [{ id: UUID3, order_index: 0 }, { id: UUID2, order_index: 1 }],
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await reorderSections(request as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(reordered);
  });
});

import { vi, describe, it, expect, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, makeParams, mockUser, UUID1, UUID2 } from './helpers';

const { createServerClient } = vi.hoisted(() => ({ createServerClient: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));
// Mock only the LLM-dependent module to prevent real API calls
vi.mock('@/lib/ai/gemini', () => ({ generateJSON: vi.fn() }));

import { POST as validateDoc } from '@/app/api/v1/documents/[documentId]/validate/route';

function makeValidateRequest(documentId: string, body: object) {
  return makeRequest(`/api/v1/documents/${documentId}/validate`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Standard mock sections with FK-joined section_versions content */
function mockSectionsData(
  sections: Array<{
    id: string;
    title: string;
    depth: number;
    order_index: number;
    content: string;
    contract?: Record<string, unknown>;
  }>,
) {
  return sections.map((s) => ({
    id: s.id,
    title: s.title,
    depth: s.depth,
    order_index: s.order_index,
    contract: s.contract ?? {},
    section_versions: { content: s.content },
  }));
}

describe('POST /api/v1/documents/:id/validate', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const req = makeValidateRequest(UUID1, { checks: ['structure'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(401);
    expect((await response.json()).error).toBe('Unauthorized');
  });

  it('returns 400 when no checks specified (empty array)', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const req = makeValidateRequest(UUID1, { checks: [] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Validation failed');
  });

  it('returns 400 for unknown check names', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const req = makeValidateRequest(UUID1, { checks: ['nonexistent_check', 'another_fake'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('Unknown checks');
    expect(body.error).toContain('nonexistent_check');
    expect(body.error).toContain('another_fake');
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null, error: { code: 'PGRST116', message: 'Not found' } }, // documents select
      ]),
    );

    const req = makeValidateRequest(UUID1, { checks: ['structure'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Document not found');
  });

  it('runs structure check and returns results', async () => {
    const sections = mockSectionsData([
      { id: UUID2, title: 'Intro', depth: 0, order_index: 0, content: 'Introduction content with enough words to not be empty.' },
    ]);

    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, title: 'Test', doc_type: 'prd', origin: 'drafted' } }, // documents select
        { data: sections }, // document_sections select (FK join)
      ]),
    );

    const req = makeValidateRequest(UUID1, { checks: ['structure'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.documentLevel).toBeDefined();
    const structureCheck = body.data.documentLevel.find((c: any) => c.name === 'structure');
    expect(structureCheck).toBeDefined();
    expect(structureCheck.passed).toBe(true);
    expect(structureCheck.message).toContain('looks good');
  });

  it('runs incomplete_content check detecting TODO markers', async () => {
    const sections = mockSectionsData([
      { id: UUID2, title: 'Intro', depth: 0, order_index: 0, content: 'Some content here with TODO markers that need attention.' },
    ]);

    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, title: 'Test', doc_type: 'prd', origin: 'drafted' } },
        { data: sections },
      ]),
    );

    const req = makeValidateRequest(UUID1, { checks: ['incomplete_content'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    const check = body.data.documentLevel.find((c: any) => c.name === 'incomplete_content');
    expect(check).toBeDefined();
    expect(check.passed).toBe(false);
    expect(check.details.found.length).toBeGreaterThan(0);
    expect(check.details.found.some((f: any) => f.label === 'TODO marker')).toBe(true);
  });

  it('runs duplication check with duplicate content', async () => {
    // Two sections with nearly identical long sentences to trigger Jaccard similarity >= 0.95
    const duplicatedSentence =
      'The comprehensive project management framework provides detailed guidelines for implementing enterprise-level solutions across all departments in the organization.';

    const sections = mockSectionsData([
      { id: UUID2, title: 'Section A', depth: 0, order_index: 0, content: duplicatedSentence },
      {
        id: '662e4567-e89b-12d3-a456-426614174000',
        title: 'Section B',
        depth: 0,
        order_index: 1,
        content: duplicatedSentence,
      },
    ]);

    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, title: 'Test', doc_type: 'prd', origin: 'drafted' } },
        { data: sections },
      ]),
    );

    const req = makeValidateRequest(UUID1, { checks: ['duplication'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(200);
    const body = await response.json();
    const check = body.data.documentLevel.find((c: any) => c.name === 'duplication');
    expect(check).toBeDefined();
    expect(check.passed).toBe(false);
    expect(check.details.matches.length).toBeGreaterThan(0);
  });

  it('blocks DSO checks for uploaded documents', async () => {
    const sections = mockSectionsData([
      { id: UUID2, title: 'Intro', depth: 0, order_index: 0, content: 'Some content.' },
    ]);

    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { id: UUID1, title: 'Uploaded Doc', doc_type: 'prd', origin: 'uploaded' } },
        { data: sections },
      ]),
    );

    const req = makeValidateRequest(UUID1, { checks: ['reserved_tokens', 'fact_integrity'] });
    const response = await validateDoc(req as never, makeParams({ documentId: UUID1 }));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('DSO-dependent checks not available');
    expect(body.error).toContain('reserved_tokens');
    expect(body.error).toContain('fact_integrity');
  });
});

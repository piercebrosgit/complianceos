import { vi, describe, it, expect, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, mockUser, UUID1, UUID2 } from './helpers';

const { createServerClient } = vi.hoisted(() => ({ createServerClient: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));
vi.mock('puppeteer', () => ({
  default: {
    launch: vi.fn().mockResolvedValue({
      newPage: vi.fn().mockResolvedValue({
        setContent: vi.fn().mockResolvedValue(undefined),
        pdf: vi.fn().mockResolvedValue(Buffer.from('fake-pdf')),
      }),
      close: vi.fn().mockResolvedValue(undefined),
    }),
  },
}));

import { POST as exportDoc } from '@/app/api/v1/export/route';

function makeExportRequest(body: object) {
  return makeRequest('/api/v1/export', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

const mockDoc = {
  id: UUID1,
  title: 'Test Doc',
  description: 'A test document.',
  doc_type: 'prd',
  global_prompt: null,
};

const mockSections = [
  {
    id: UUID2,
    title: 'Introduction',
    depth: 0,
    order_index: 0,
    active_version_id: UUID2,
    section_versions: { content: 'Intro content here.', content_html: '' },
  },
];

describe('POST /api/v1/export', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const req = makeExportRequest({ document_id: UUID1, format: 'markdown' });
    const response = await exportDoc(req as never);
    expect(response.status).toBe(401);
    expect((await response.json()).error).toBe('Unauthorized');
  });

  it('returns 400 for invalid format', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const req = makeExportRequest({ document_id: UUID1, format: 'html' });
    const response = await exportDoc(req as never);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe('Validation failed');
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null, error: { code: 'PGRST116', message: 'Not found' } }, // documents select
      ]),
    );

    const req = makeExportRequest({ document_id: UUID1, format: 'markdown' });
    const response = await exportDoc(req as never);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Document not found');
  });

  it('exports markdown format with correct content', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: mockDoc },      // documents select
        { data: mockSections },  // document_sections select
      ]),
    );

    const req = makeExportRequest({ document_id: UUID1, format: 'markdown' });
    const response = await exportDoc(req as never);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/markdown');
    expect(response.headers.get('Content-Disposition')).toContain('Test%20Doc');

    const text = await response.text();
    expect(text).toContain('# Test Doc');
    expect(text).toContain('A test document.');
    expect(text).toContain('## Introduction');
    expect(text).toContain('Intro content here.');
  });

  it('exports docx format (returns correct content-type)', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: mockDoc },
        { data: mockSections },
      ]),
    );

    const req = makeExportRequest({ document_id: UUID1, format: 'docx' });
    const response = await exportDoc(req as never);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(response.headers.get('Content-Disposition')).toContain('.docx');
  });

  it('exports pdf format (returns application/pdf content-type)', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: mockDoc },
        { data: mockSections },
      ]),
    );

    const req = makeExportRequest({ document_id: UUID1, format: 'pdf' });
    const response = await exportDoc(req as never);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toContain('.pdf');
  });
});

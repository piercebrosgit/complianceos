import { vi, describe, it, expect, beforeEach } from 'vitest';
import { createMockSupabase, mockUser, UUID1, UUID2, UUID3, ORG_ID } from './helpers';

const { createServerClient } = vi.hoisted(() => ({ createServerClient: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));
vi.mock('@/lib/utils/markdown-to-html', () => ({
  markdownToHtml: vi.fn().mockResolvedValue('<p>converted</p>'),
}));

import { POST as importDoc } from '@/app/api/v1/documents/import/route';

function makeImportRequest(fileName: string, content: string, docType = 'prd') {
  const file = new File([content], fileName, { type: 'text/markdown' });
  const formData = new FormData();
  formData.append('file', file);
  formData.append('doc_type', docType);
  const req = new Request('http://localhost/api/v1/documents/import', {
    method: 'POST',
    body: formData,
  });
  (req as any).nextUrl = new URL('http://localhost/api/v1/documents/import');
  return req;
}

describe('POST /api/v1/documents/import', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const req = makeImportRequest('test.md', '# Hello\nWorld');
    const response = await importDoc(req as any);
    expect(response.status).toBe(401);
    expect((await response.json()).error).toBe('Unauthorized');
  });

  it('returns 400 for invalid file extension (.pdf)', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const file = new File(['some content'], 'document.pdf', { type: 'application/pdf' });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('doc_type', 'prd');
    const req = new Request('http://localhost/api/v1/documents/import', {
      method: 'POST',
      body: formData,
    });
    (req as any).nextUrl = new URL('http://localhost/api/v1/documents/import');

    const response = await importDoc(req as any);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('Unsupported file type');
  });

  it('returns 400 for empty file', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const req = makeImportRequest('empty.md', '   ');
    const response = await importDoc(req as any);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('File is empty');
  });

  it('returns 400 when no file provided', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const formData = new FormData();
    formData.append('doc_type', 'prd');
    const req = new Request('http://localhost/api/v1/documents/import', {
      method: 'POST',
      body: formData,
    });
    (req as any).nextUrl = new URL('http://localhost/api/v1/documents/import');

    const response = await importDoc(req as any);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('No file provided');
  });

  it('returns 400 when no org found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null }, // org_members returns nothing
      ]),
    );

    const req = makeImportRequest('test.md', '# Hello\nWorld');
    const response = await importDoc(req as any);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('No organization found');
  });

  it('creates document and returns 201 for valid .md file', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },     // org_members
        { data: { id: UUID1 } },           // documents insert
        // Single section (no headings → entire content is one section):
        { data: { id: UUID2 } },           // document_sections insert
        { data: { id: UUID3 } },           // section_versions insert
        {},                                 // document_sections update (active_version_id)
      ]),
    );

    const req = makeImportRequest('test.md', 'Some plain text without headings.');
    const response = await importDoc(req as any);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data.id).toBe(UUID1);
    expect(body.data.sectionCount).toBe(1);
  });

  it('parses multiple sections from markdown headings', async () => {
    const markdown = [
      '# Introduction',
      'Intro content here.',
      '# Requirements',
      'Requirements content here.',
      '# Conclusion',
      'Conclusion content here.',
    ].join('\n');

    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },     // org_members
        { data: { id: UUID1 } },           // documents insert
        // Section 1: Introduction
        { data: { id: UUID2 } },           // document_sections insert
        { data: { id: UUID3 } },           // section_versions insert
        {},                                 // document_sections update
        // Section 2: Requirements
        { data: { id: UUID2 } },           // document_sections insert
        { data: { id: UUID3 } },           // section_versions insert
        {},                                 // document_sections update
        // Section 3: Conclusion
        { data: { id: UUID2 } },           // document_sections insert
        { data: { id: UUID3 } },           // section_versions insert
        {},                                 // document_sections update
      ]),
    );

    const req = makeImportRequest('multi.md', markdown);
    const response = await importDoc(req as any);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data.id).toBe(UUID1);
    expect(body.data.sectionCount).toBe(3);
  });

  it('returns 201 for .txt file', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },     // org_members
        { data: { id: UUID1 } },           // documents insert
        // Single section (plain text, no headings):
        { data: { id: UUID2 } },           // document_sections insert
        { data: { id: UUID3 } },           // section_versions insert
        {},                                 // document_sections update
      ]),
    );

    const file = new File(['Plain text content here.'], 'notes.txt', { type: 'text/plain' });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('doc_type', 'custom');
    const req = new Request('http://localhost/api/v1/documents/import', {
      method: 'POST',
      body: formData,
    });
    (req as any).nextUrl = new URL('http://localhost/api/v1/documents/import');

    const response = await importDoc(req as any);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data.id).toBe(UUID1);
    expect(body.data.sectionCount).toBe(1);
  });
});

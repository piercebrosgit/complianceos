import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockSupabase, makeRequest, mockUser, UUID1, UUID2, ORG_ID, USER_ID } from './helpers';

const { createServerClient } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ createServerClient }));

import { GET as listProjects, POST as createProject } from '@/app/api/v1/projects/route';
import { GET as listTemplates, POST as createTemplate } from '@/app/api/v1/templates/route';
import { GET as getSettings, PATCH as updateSettings } from '@/app/api/v1/users/settings/route';
import { POST as exportDoc } from '@/app/api/v1/export/route';

/* ====================== PROJECTS ====================== */

describe('GET /api/v1/projects', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));
    const response = await listProjects();
    expect(response.status).toBe(401);
  });

  it('returns projects list', async () => {
    const projects = [{ id: UUID1, name: 'Project A' }];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: projects }]),
    );

    const response = await listProjects();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(projects);
  });
});

describe('POST /api/v1/projects', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/projects', {
      method: 'POST',
      body: JSON.stringify({ name: '' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createProject(request as never);
    expect(response.status).toBe(400);
  });

  it('returns 400 when no org found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );

    const request = makeRequest('/api/v1/projects', {
      method: 'POST',
      body: JSON.stringify({ name: 'New Project' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createProject(request as never);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('No organization found');
  });

  it('creates project and returns 201', async () => {
    const project = { id: UUID1, name: 'New Project', org_id: ORG_ID };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } }, // org_members
        { data: project },             // insert
      ]),
    );

    const request = makeRequest('/api/v1/projects', {
      method: 'POST',
      body: JSON.stringify({ name: 'New Project' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createProject(request as never);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data).toEqual(project);
  });
});

/* ====================== TEMPLATES ====================== */

describe('GET /api/v1/templates', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));
    const response = await listTemplates();
    expect(response.status).toBe(401);
  });

  it('returns 400 when no org found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [{ data: null }]),
    );
    const response = await listTemplates();
    expect(response.status).toBe(400);
  });

  it('returns templates list', async () => {
    const templates = [{ id: UUID1, name: 'PRD Template', is_system: true }];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } }, // org_members
        { data: templates },           // templates query
      ]),
    );

    const response = await listTemplates();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(templates);
  });
});

describe('POST /api/v1/templates', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/templates', {
      method: 'POST',
      body: JSON.stringify({ name: '' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createTemplate(request as never);
    expect(response.status).toBe(400);
  });

  it('creates template and returns 201', async () => {
    const template = { id: UUID1, name: 'My Template', doc_type: 'prd' };
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },
        { data: template },
      ]),
    );

    const request = makeRequest('/api/v1/templates', {
      method: 'POST',
      body: JSON.stringify({ name: 'My Template', doc_type: 'prd' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await createTemplate(request as never);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data).toEqual(template);
  });
});

/* ====================== USER SETTINGS ====================== */

describe('GET /api/v1/users/settings', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));
    const response = await getSettings();
    expect(response.status).toBe(401);
  });

  it('returns defaults when no settings exist', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },                          // org_members
        { data: null, error: { code: 'PGRST116', message: '' } }, // no settings row
      ]),
    );

    const response = await getSettings();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.theme).toBe('system');
    expect(body.data.density).toBe('comfortable');
  });

  it('masks API keys in response', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },
        {
          data: {
            user_id: USER_ID,
            org_id: ORG_ID,
            theme: 'dark',
            gemini_api_key_encrypted: 'secret-key',
            tavily_api_key_encrypted: 'another-secret',
          },
        },
      ]),
    );

    const response = await getSettings();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.has_gemini_api_key).toBe(true);
    expect(body.data.has_tavily_api_key).toBe(true);
    // Keys should be undefined/removed
    expect(body.data.gemini_api_key_encrypted).toBeUndefined();
    expect(body.data.tavily_api_key_encrypted).toBeUndefined();
  });
});

describe('PATCH /api/v1/users/settings', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/users/settings', {
      method: 'PATCH',
      body: JSON.stringify({ theme: 'invalid-theme' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateSettings(request as never);
    expect(response.status).toBe(400);
  });

  it('updates existing settings', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },                // org_members
        { data: { id: UUID1 } },                     // existing check
        { data: { theme: 'dark', density: 'compact' } }, // update result
      ]),
    );

    const request = makeRequest('/api/v1/users/settings', {
      method: 'PATCH',
      body: JSON.stringify({ theme: 'dark', density: 'compact' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateSettings(request as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.theme).toBe('dark');
  });

  it('creates settings when none exist', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: { org_id: ORG_ID } },
        { data: null },                               // no existing settings
        { data: { theme: 'light', density: 'comfortable' } }, // insert result
      ]),
    );

    const request = makeRequest('/api/v1/users/settings', {
      method: 'PATCH',
      body: JSON.stringify({ theme: 'light' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await updateSettings(request as never);
    expect(response.status).toBe(200);
  });
});

/* ====================== EXPORT ====================== */

describe('POST /api/v1/export', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(null));

    const request = makeRequest('/api/v1/export', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, format: 'markdown' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await exportDoc(request as never);
    expect(response.status).toBe(401);
  });

  it('returns 400 for invalid body', async () => {
    createServerClient.mockResolvedValue(createMockSupabase(mockUser));

    const request = makeRequest('/api/v1/export', {
      method: 'POST',
      body: JSON.stringify({ format: 'html' }), // invalid format, missing doc id
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await exportDoc(request as never);
    expect(response.status).toBe(400);
  });

  it('returns 404 when document not found', async () => {
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: null, error: { code: 'PGRST116' } },
      ]),
    );

    const request = makeRequest('/api/v1/export', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, format: 'markdown' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await exportDoc(request as never);
    expect(response.status).toBe(404);
  });

  it('exports markdown with correct content-type', async () => {
    const doc = { id: UUID1, title: 'My Document', description: 'A test doc', doc_type: 'prd' };
    const sections = [
      {
        id: UUID2,
        title: 'Introduction',
        depth: 0,
        order_index: 0,
        active_version_id: UUID2,
        section_versions: { content: 'This is the intro content.', content_html: '' },
      },
    ];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: doc },     // document lookup
        { data: sections }, // sections lookup
      ]),
    );

    const request = makeRequest('/api/v1/export', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, format: 'markdown' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await exportDoc(request as never);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/markdown');

    const text = await response.text();
    expect(text).toContain('# My Document');
    expect(text).toContain('## Introduction');
    expect(text).toContain('This is the intro content.');
  });

  it('exports pdf format with storage upload', async () => {
    const doc = { id: UUID1, title: 'My Doc', description: null, doc_type: 'prd' };
    const sections = [
      {
        id: UUID2, title: 'Section 1', depth: 0, order_index: 0,
        active_version_id: UUID2,
        section_versions: { content: 'Content here.', content_html: '' },
      },
    ];
    createServerClient.mockResolvedValue(
      createMockSupabase(mockUser, [
        { data: doc },
        { data: sections },
        { data: { org_id: ORG_ID } }, // org_members for version record
        {},                            // document_versions insert
      ]),
    );

    const request = makeRequest('/api/v1/export', {
      method: 'POST',
      body: JSON.stringify({ document_id: UUID1, format: 'pdf' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const response = await exportDoc(request as never);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.format).toBe('pdf');
    expect(body.data.download_url).toBeTruthy();
  });
});

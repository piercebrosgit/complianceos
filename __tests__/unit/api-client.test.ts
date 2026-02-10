import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from '@/lib/utils/api-client';

describe('api client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function mockFetch(status: number, body: unknown, ok = true) {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: ok ?? (status >= 200 && status < 300),
      status,
      json: () => Promise.resolve(body),
    });
  }

  describe('get', () => {
    it('makes GET request to correct URL', async () => {
      mockFetch(200, { id: '123' });

      const result = await api.get<{ id: string }>('/documents');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/documents',
        expect.objectContaining({ method: 'GET' })
      );
      expect(result.data).toEqual({ id: '123' });
      expect(result.error).toBeNull();
      expect(result.status).toBe(200);
    });

    it('returns error for non-ok response', async () => {
      mockFetch(404, { error: 'Not found' }, false);

      const result = await api.get('/documents/unknown');
      expect(result.data).toBeNull();
      expect(result.error).toBe('Not found');
      expect(result.status).toBe(404);
    });

    it('handles network errors', async () => {
      (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Network error'));

      const result = await api.get('/documents');
      expect(result.data).toBeNull();
      expect(result.error).toBe('Network error');
      expect(result.status).toBe(0);
    });

    it('handles non-JSON response on error', async () => {
      (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('Not JSON')),
      });

      const result = await api.get('/broken');
      expect(result.data).toBeNull();
      expect(result.error).toContain('500');
    });
  });

  describe('post', () => {
    it('sends POST with JSON body', async () => {
      mockFetch(201, { id: 'new-1' });

      const result = await api.post<{ id: string }>('/documents', { title: 'New Doc' });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/documents',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ title: 'New Doc' }),
        })
      );
      expect(result.data).toEqual({ id: 'new-1' });
    });

    it('sends POST without body', async () => {
      mockFetch(200, { success: true });

      await api.post('/jobs/123/cancel');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/jobs/123/cancel',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  describe('patch', () => {
    it('sends PATCH with body', async () => {
      mockFetch(200, { updated: true });

      await api.patch('/documents/123', { title: 'Updated' });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/documents/123',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ title: 'Updated' }),
        })
      );
    });
  });

  describe('put', () => {
    it('sends PUT with body', async () => {
      mockFetch(200, { replaced: true });

      await api.put('/settings', { theme: 'dark' });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/settings',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ theme: 'dark' }),
        })
      );
    });
  });

  describe('delete', () => {
    it('sends DELETE request', async () => {
      mockFetch(200, { deleted: true });

      await api.delete('/documents/123');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/documents/123',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  describe('headers', () => {
    it('sets Content-Type to application/json', async () => {
      mockFetch(200, {});

      await api.get('/test');

      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/v1/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });
  });
});

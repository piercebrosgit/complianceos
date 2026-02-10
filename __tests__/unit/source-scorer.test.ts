import { describe, it, expect, vi } from 'vitest';

// Since scoreDomainHeuristic is not exported, we test it through the module's internal behavior.
// We can test the heuristic by importing the module and calling scoreSource with a mock Supabase
// that returns no trusted source, forcing fallback to heuristic scoring.

// Mock Supabase client
const mockSupabase = {
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  or: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  single: vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST116' } }),
  in: vi.fn().mockReturnThis(),
};

// We need to use the actual module import
import { scoreSource, scoreSources } from '@/lib/research/source-scorer';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabase = mockSupabase as unknown as SupabaseClient;

describe('scoreSource', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock to return no trusted source
    mockSupabase.single.mockResolvedValue({ data: null, error: { code: 'PGRST116' } });
  });

  it('scores .gov domains with high reliability', async () => {
    const result = await scoreSource(supabase, 'org1', 'data.gov');
    expect(result.reliability).toBeGreaterThanOrEqual(0.85);
    expect(result.isTrusted).toBe(false);
  });

  it('scores .edu domains with high reliability', async () => {
    const result = await scoreSource(supabase, 'org1', 'mit.edu');
    expect(result.reliability).toBeGreaterThanOrEqual(0.8);
  });

  it('scores unknown domains with default score', async () => {
    const result = await scoreSource(supabase, 'org1', 'randomsite.com');
    expect(result.reliability).toBe(0.5);
  });

  it('scores reddit with low reliability', async () => {
    const result = await scoreSource(supabase, 'org1', 'reddit.com');
    expect(result.reliability).toBeLessThanOrEqual(0.4);
  });

  it('returns trusted source data when found', async () => {
    mockSupabase.single.mockResolvedValueOnce({
      data: {
        domain: 'example.com',
        reliability_score: 0.95,
        category: 'academic',
      },
      error: null,
    });

    const result = await scoreSource(supabase, 'org1', 'example.com');
    expect(result.reliability).toBe(0.95);
    expect(result.isTrusted).toBe(true);
    expect(result.category).toBe('academic');
  });
});

describe('scoreSources', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock batch query to return empty
    mockSupabase.or.mockReturnThis();
    // For scoreSources, the chain is: from().select().in().or()
    // We need the last call in the chain to resolve
    mockSupabase.or.mockResolvedValue({ data: [], error: null });
  });

  it('scores multiple domains', async () => {
    const results = await scoreSources(supabase, 'org1', ['example.gov', 'reddit.com']);
    expect(results.size).toBe(2);
    const govScore = results.get('example.gov');
    expect(govScore).toBeDefined();
    expect(govScore!.reliability).toBeGreaterThanOrEqual(0.85);
  });

  it('deduplicates domains', async () => {
    const results = await scoreSources(supabase, 'org1', ['test.com', 'test.com', 'test.com']);
    expect(results.size).toBe(1);
  });

  it('returns empty map for empty input', async () => {
    const results = await scoreSources(supabase, 'org1', []);
    expect(results.size).toBe(0);
  });
});

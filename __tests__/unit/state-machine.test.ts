import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

// Mock Supabase client with chainable methods
function createMockSupabase() {
  const mock: Record<string, ReturnType<typeof vi.fn>> = {};

  const chain = () => {
    const obj: Record<string, unknown> = {};
    for (const method of ['select', 'eq', 'single', 'update', 'insert', 'in', 'from', 'order', 'limit', 'lt']) {
      obj[method] = vi.fn().mockReturnValue(obj);
    }
    // Default terminal calls
    (obj.single as ReturnType<typeof vi.fn>).mockResolvedValue({ data: null, error: null });
    return obj;
  };

  const chainObj = chain();
  mock.from = vi.fn().mockReturnValue(chainObj);
  return { mock, chain: chainObj };
}

import { updateDSO } from '@/lib/generation/state-machine';

describe('updateDSO', () => {
  let mockChain: Record<string, unknown>;
  let supabase: SupabaseClient;

  beforeEach(() => {
    const { mock, chain } = createMockSupabase();
    mockChain = chain;
    supabase = mock as unknown as SupabaseClient;
  });

  it('throws when DSO not found', async () => {
    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: null,
      error: { message: 'Not found', code: 'PGRST116' },
    });

    await expect(
      updateDSO(supabase, 'doc-123', 'Some content', 'Section 1')
    ).rejects.toThrow('DSO not found');
  });

  it('extracts bold glossary terms', async () => {
    let updatedData: Record<string, unknown> = {};

    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'dso-1',
        glossary: {},
        entities: {},
        cross_references: [],
        style_profile: { tone: 'professional', formality: 5, technicalLevel: 5, voice: 'active' },
      },
      error: null,
    });

    (mockChain.update as ReturnType<typeof vi.fn>).mockImplementation((data: Record<string, unknown>) => {
      updatedData = data;
      return mockChain;
    });

    await updateDSO(
      supabase,
      'doc-123',
      '**Application Programming Interface**: A set of protocols and tools for building software applications.',
      'API Section'
    );

    expect(updatedData.glossary).toBeDefined();
    const glossary = JSON.parse(JSON.stringify(updatedData.glossary));
    expect(glossary['Application Programming Interface']).toBeDefined();
  });

  it('extracts acronyms from content', async () => {
    let updatedData: Record<string, unknown> = {};

    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'dso-1',
        glossary: {},
        entities: {},
        cross_references: [],
        style_profile: { tone: 'professional', formality: 5, technicalLevel: 5, voice: 'active' },
      },
      error: null,
    });

    (mockChain.update as ReturnType<typeof vi.fn>).mockImplementation((data: Record<string, unknown>) => {
      updatedData = data;
      return mockChain;
    });

    await updateDSO(
      supabase,
      'doc-123',
      'An Application Programming Interface (API) enables seamless integration. Cloud Service Provider (CSP) helps scale.',
      'Tech Section'
    );

    const glossary = JSON.parse(JSON.stringify(updatedData.glossary));
    // The regex captures the full name before the acronym
    expect(glossary['API']).toBeDefined();
    expect(glossary['API']).toContain('Application Programming Interface');
  });

  it('extracts cross-references', async () => {
    let updatedData: Record<string, unknown> = {};

    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'dso-1',
        glossary: {},
        entities: {},
        cross_references: [],
        style_profile: { tone: 'professional', formality: 5, technicalLevel: 5, voice: 'active' },
      },
      error: null,
    });

    (mockChain.update as ReturnType<typeof vi.fn>).mockImplementation((data: Record<string, unknown>) => {
      updatedData = data;
      return mockChain;
    });

    await updateDSO(
      supabase,
      'doc-123',
      'As discussed in the Introduction, the system architecture follows microservices patterns. See the Architecture Overview for more details.',
      'Implementation Details'
    );

    const crossRefs = JSON.parse(JSON.stringify(updatedData.cross_references)) as Array<{
      fromSection: string;
      toSection: string;
    }>;
    expect(crossRefs.length).toBeGreaterThan(0);
    expect(crossRefs[0].fromSection).toBe('Implementation Details');
  });

  it('extracts entities that appear multiple times', async () => {
    let updatedData: Record<string, unknown> = {};

    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'dso-1',
        glossary: {},
        entities: {},
        cross_references: [],
        style_profile: { tone: 'professional', formality: 5, technicalLevel: 5, voice: 'active' },
      },
      error: null,
    });

    (mockChain.update as ReturnType<typeof vi.fn>).mockImplementation((data: Record<string, unknown>) => {
      updatedData = data;
      return mockChain;
    });

    await updateDSO(
      supabase,
      'doc-123',
      'Acme Corporation is a leading technology company. Acme Corporation provides enterprise solutions. Acme Corporation was founded in 2020.',
      'Company Overview'
    );

    const entities = JSON.parse(JSON.stringify(updatedData.entities));
    expect(entities['Acme Corporation']).toBeDefined();
    expect(entities['Acme Corporation'].firstOccurrence).toBe('Company Overview');
  });

  it('preserves existing glossary entries', async () => {
    let updatedData: Record<string, unknown> = {};

    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'dso-1',
        glossary: { 'Existing Term': 'Existing definition' },
        entities: {},
        cross_references: [],
        style_profile: { tone: 'professional', formality: 5, technicalLevel: 5, voice: 'active' },
      },
      error: null,
    });

    (mockChain.update as ReturnType<typeof vi.fn>).mockImplementation((data: Record<string, unknown>) => {
      updatedData = data;
      return mockChain;
    });

    await updateDSO(
      supabase,
      'doc-123',
      'Simple content with no special terms.',
      'Basic Section'
    );

    const glossary = JSON.parse(JSON.stringify(updatedData.glossary));
    expect(glossary['Existing Term']).toBe('Existing definition');
  });

  it('updates style profile based on content analysis', async () => {
    let updatedData: Record<string, unknown> = {};

    (mockChain.single as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {
        id: 'dso-1',
        glossary: {},
        entities: {},
        cross_references: [],
        style_profile: { tone: 'professional', formality: 5, technicalLevel: 5, voice: 'active' },
      },
      error: null,
    });

    (mockChain.update as ReturnType<typeof vi.fn>).mockImplementation((data: Record<string, unknown>) => {
      updatedData = data;
      return mockChain;
    });

    await updateDSO(
      supabase,
      'doc-123',
      'The implementation leverages sophisticated algorithmic approaches to optimize performance characteristics. Through comprehensive benchmarking and rigorous validation, the infrastructure demonstrates significant improvements in throughput and latency.',
      'Performance Analysis'
    );

    const style = JSON.parse(JSON.stringify(updatedData.style_profile));
    expect(style.tone).toBe('professional');
    // Technical content should have reasonable formality and technical levels
    expect(style.formality).toBeGreaterThanOrEqual(1);
    expect(style.formality).toBeLessThanOrEqual(10);
    expect(style.technicalLevel).toBeGreaterThanOrEqual(1);
    expect(style.technicalLevel).toBeLessThanOrEqual(10);
  });
});

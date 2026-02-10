import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createJob,
  startJob,
  updateJobProgress,
  isJobCancelled,
  completeJob,
  failJob,
  createJobStep,
  completeJobStep,
  acquireDocumentLock,
} from '@/lib/generation/job-manager';

/**
 * Creates a fully chainable mock that supports patterns like:
 *   .from('x').update({}).eq('id', y).select('col').single()
 *   .from('x').select('col').eq('k', v).single()
 *   .from('x').update({}).eq('id', y)  // terminal at eq
 *   .from('x').delete().eq('k', v)
 *   .from('x').insert({}).select('id').single()
 *
 * Terminal resolution defaults: `.single()` resolves, others return chain.
 * Use `setSingleResult` / `setTerminalResult` to configure per-test.
 */
function buildMockSupabase(singleResult?: { data: unknown; error: unknown }) {
  // Build a self-referencing chain where every method returns the chain
  const chain: Record<string, ReturnType<typeof vi.fn>> = {};
  const methods = ['select', 'eq', 'single', 'insert', 'update', 'delete', 'in', 'order', 'limit', 'lt'];

  for (const method of methods) {
    chain[method] = vi.fn().mockReturnValue(chain);
  }

  // Make single() the terminal - resolves with data
  if (singleResult) {
    chain.single.mockResolvedValue(singleResult);
  }

  const fromFn = vi.fn().mockReturnValue(chain);

  return {
    supabase: { from: fromFn } as unknown as SupabaseClient,
    chain,
    fromFn,
  };
}

describe('createJob', () => {
  it('creates a job and returns its ID', async () => {
    const { supabase } = buildMockSupabase({ data: { id: 'job-123' }, error: null });

    const jobId = await createJob(supabase, 'doc-1', 'org-1', 'user-1', 'generate');
    expect(jobId).toBe('job-123');
    expect(supabase.from).toHaveBeenCalledWith('jobs');
  });

  it('throws on insert failure', async () => {
    const { supabase } = buildMockSupabase({ data: null, error: { message: 'Insert failed' } });

    await expect(createJob(supabase, 'doc-1', 'org-1', 'user-1', 'generate')).rejects.toThrow(
      'Failed to create job'
    );
  });
});

describe('startJob', () => {
  it('marks job as running', async () => {
    // startJob ends at .eq() so we need eq to resolve
    const { supabase, chain } = buildMockSupabase();
    // The chain is: .update({}).eq('id', jobId) - eq is terminal here
    // Make the last eq call resolve
    chain.eq.mockResolvedValue({ error: null });

    await expect(startJob(supabase, 'job-123')).resolves.not.toThrow();
    expect(supabase.from).toHaveBeenCalledWith('jobs');
  });

  it('throws on update failure', async () => {
    const { supabase, chain } = buildMockSupabase();
    chain.eq.mockResolvedValue({ error: { message: 'Update failed' } });

    await expect(startJob(supabase, 'job-123')).rejects.toThrow('Failed to start job');
  });
});

describe('isJobCancelled', () => {
  it('returns true when status is cancelled', async () => {
    const { supabase } = buildMockSupabase({ data: { status: 'cancelled' }, error: null });
    expect(await isJobCancelled(supabase, 'job-123')).toBe(true);
  });

  it('returns false when status is running', async () => {
    const { supabase } = buildMockSupabase({ data: { status: 'running' }, error: null });
    expect(await isJobCancelled(supabase, 'job-123')).toBe(false);
  });

  it('returns true when job cannot be read', async () => {
    const { supabase } = buildMockSupabase({ data: null, error: { message: 'Not found' } });
    expect(await isJobCancelled(supabase, 'job-123')).toBe(true);
  });
});

describe('updateJobProgress', () => {
  it('merges progress with existing data', async () => {
    let updateArg: Record<string, unknown> = {};
    const { supabase, chain } = buildMockSupabase();

    // The flow: from('jobs').select().eq().single() then from('jobs').update().eq()
    // First single() call returns current progress
    chain.single.mockResolvedValueOnce({
      data: {
        progress: { totalSections: 10, completedSections: 3, chapters: { ch1: 'running' } },
      },
      error: null,
    });

    // First two eq calls are in the fetch chain (.select().eq().single()) - must return chain
    // Third eq call is terminal (.update().eq()) - needs to be awaitable
    chain.eq
      .mockReturnValueOnce(chain)  // first eq in .select('progress').eq('id', jobId) -> chain for .single()
      .mockReturnValueOnce(chain); // second eq in .update({}).eq('id', jobId) -> terminal (await gets chain, no error)

    chain.update.mockImplementation((data: Record<string, unknown>) => {
      updateArg = data;
      return chain;
    });

    await updateJobProgress(supabase, 'job-123', {
      completedSections: 5,
      currentSection: 'Section 4',
    });

    const progress = JSON.parse(JSON.stringify(updateArg.progress));
    expect(progress.totalSections).toBe(10);
    expect(progress.completedSections).toBe(5);
    expect(progress.currentSection).toBe('Section 4');
  });

  it('throws when fetch fails', async () => {
    const { supabase } = buildMockSupabase({ data: null, error: { message: 'Not found' } });

    await expect(
      updateJobProgress(supabase, 'job-123', { completedSections: 1 })
    ).rejects.toThrow('Failed to fetch job');
  });
});

describe('completeJob', () => {
  it('marks job completed and updates document status', async () => {
    // completeJob chains: .update({}).eq().select().single()
    // Then calls .from('documents').update().eq() and .from('document_locks').delete().eq()
    const { supabase, chain } = buildMockSupabase({
      data: { document_id: 'doc-1' },
      error: null,
    });
    // For the subsequent .update().eq() and .delete().eq() calls (terminal at eq)
    // eq should also resolve fine - since chain self-references and eq -> chain -> eq resolves
    // But we need eq to BOTH return chain AND resolve. Since from() is called multiple times,
    // the first from().update().eq().select().single() uses single() as terminal.
    // Subsequent from() calls: .update().eq() and .delete().eq() - eq is terminal.
    // Since eq returns chain (which is thenable via single?), we actually need eq to also resolve.
    // The simplest: make eq resolve when it's the terminal.

    // Actually the tricky part: completeJob calls from() 3 times (jobs, documents, document_locks).
    // Each returns the same chain. The first call ends at .single(), the second at .eq(), the third at .eq().
    // Since chain.eq returns chain, and chain is not a promise, the await on .eq() will just get the chain obj.
    // But JS will await it - and since chain doesn't have a .then(), it'll just return the chain immediately.
    // Destructuring { error } from the chain gives undefined which is falsy -> no error thrown.

    await expect(completeJob(supabase, 'job-123')).resolves.not.toThrow();
    expect(supabase.from).toHaveBeenCalledWith('jobs');
  });

  it('throws when update fails', async () => {
    const { supabase } = buildMockSupabase({ data: null, error: { message: 'Update failed' } });

    await expect(completeJob(supabase, 'job-123')).rejects.toThrow('Failed to complete job');
  });
});

describe('failJob', () => {
  it('marks job as failed with reason', async () => {
    const { supabase } = buildMockSupabase({
      data: { document_id: 'doc-1' },
      error: null,
    });

    await expect(failJob(supabase, 'job-123', 'Out of tokens')).resolves.not.toThrow();
  });

  it('throws when job not found', async () => {
    const { supabase } = buildMockSupabase({ data: null, error: { message: 'Not found' } });

    await expect(failJob(supabase, 'job-123', 'Error')).rejects.toThrow('Failed to mark job as failed');
  });
});

describe('createJobStep', () => {
  it('creates a step and returns its ID', async () => {
    const { supabase } = buildMockSupabase({ data: { id: 'step-1' }, error: null });

    const stepId = await createJobStep(supabase, 'job-1', 'section-1', 'chapter-1');
    expect(stepId).toBe('step-1');
    expect(supabase.from).toHaveBeenCalledWith('job_steps');
  });

  it('handles null chapter ID', async () => {
    const { supabase } = buildMockSupabase({ data: { id: 'step-2' }, error: null });

    const stepId = await createJobStep(supabase, 'job-1', 'section-1', null);
    expect(stepId).toBe('step-2');
  });
});

describe('completeJobStep', () => {
  it('updates step with token data', async () => {
    const { supabase, chain } = buildMockSupabase();
    // completeJobStep ends at .eq() which is terminal
    chain.eq.mockResolvedValue({ error: null });

    await expect(
      completeJobStep(supabase, 'step-1', {
        promptTokens: 500,
        completionTokens: 200,
      })
    ).resolves.not.toThrow();
  });

  it('supports failure status', async () => {
    const { supabase, chain } = buildMockSupabase();
    chain.eq.mockResolvedValue({ error: null });

    await expect(
      completeJobStep(supabase, 'step-1', {
        promptTokens: 500,
        completionTokens: 0,
        status: 'failed',
        failureReason: 'LLM timeout',
      })
    ).resolves.not.toThrow();
  });

  it('throws when update fails', async () => {
    const { supabase, chain } = buildMockSupabase();
    chain.eq.mockResolvedValue({ error: { message: 'DB error' } });

    await expect(
      completeJobStep(supabase, 'step-1', {
        promptTokens: 500,
        completionTokens: 200,
      })
    ).rejects.toThrow('Failed to complete job step');
  });
});

describe('acquireDocumentLock', () => {
  it('acquires lock when no existing lock', async () => {
    const { supabase, chain } = buildMockSupabase();

    // First query: .select().eq().single() -> no lock found
    chain.single.mockResolvedValueOnce({
      data: null,
      error: { code: 'PGRST116' },
    });

    // Second query: .insert() -> chain, no error
    // Since insert returns chain and there's no terminal await that needs resolution,
    // the code just checks for error property on the result of awaiting insert()

    await expect(acquireDocumentLock(supabase, 'doc-1', 'job-1', 'user-1')).resolves.toBe(true);
  });

  it('fails when active lock exists', async () => {
    const { supabase, chain } = buildMockSupabase();

    chain.single.mockResolvedValueOnce({
      data: {
        id: 'lock-1',
        heartbeat_at: new Date().toISOString(),
        job_id: 'other-job',
      },
      error: null,
    });

    const result = await acquireDocumentLock(supabase, 'doc-1', 'job-1', 'user-1');
    expect(result).toBe(false);
  });

  it('acquires lock when existing lock is stale', async () => {
    const { supabase, chain } = buildMockSupabase();

    // Return stale lock (old heartbeat)
    const staleTime = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    chain.single.mockResolvedValueOnce({
      data: {
        id: 'lock-1',
        heartbeat_at: staleTime,
        job_id: 'old-job',
      },
      error: null,
    });

    // Delete + insert will use chain methods that return chain (no errors)
    const result = await acquireDocumentLock(supabase, 'doc-1', 'job-1', 'user-1');
    expect(result).toBe(true);
  });
});

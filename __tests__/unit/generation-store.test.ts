import { describe, it, expect, beforeEach } from 'vitest';
import { useGenerationStore } from '@/lib/stores/generation-store';

describe('useGenerationStore', () => {
  beforeEach(() => {
    useGenerationStore.getState().reset();
  });

  it('starts with initial state', () => {
    const state = useGenerationStore.getState();
    expect(state.activeJob).toBeNull();
    expect(state.jobProgress).toBeNull();
    expect(state.sectionStatuses).toEqual({});
    expect(state.isGenerating).toBe(false);
  });

  it('sets active job', () => {
    const job = { id: 'job-1', status: 'running' } as never;
    useGenerationStore.getState().setActiveJob(job);
    expect(useGenerationStore.getState().activeJob).toBe(job);
  });

  it('clears active job', () => {
    useGenerationStore.getState().setActiveJob({ id: 'job-1' } as never);
    useGenerationStore.getState().setActiveJob(null);
    expect(useGenerationStore.getState().activeJob).toBeNull();
  });

  it('updates progress', () => {
    useGenerationStore.getState().updateProgress({
      totalSections: 10,
      completedSections: 3,
      currentSection: 'Section 4',
      chapters: {},
    });

    const progress = useGenerationStore.getState().jobProgress;
    expect(progress?.totalSections).toBe(10);
    expect(progress?.completedSections).toBe(3);
    expect(progress?.currentSection).toBe('Section 4');
  });

  it('updates section status', () => {
    useGenerationStore.getState().updateSectionStatus('sec-1', 'running');
    useGenerationStore.getState().updateSectionStatus('sec-2', 'validated');

    const statuses = useGenerationStore.getState().sectionStatuses;
    expect(statuses['sec-1']).toBe('running');
    expect(statuses['sec-2']).toBe('validated');
  });

  it('overwrites previous section status', () => {
    useGenerationStore.getState().updateSectionStatus('sec-1', 'queued');
    useGenerationStore.getState().updateSectionStatus('sec-1', 'running');
    expect(useGenerationStore.getState().sectionStatuses['sec-1']).toBe('running');
  });

  it('sets generating flag', () => {
    useGenerationStore.getState().setGenerating(true);
    expect(useGenerationStore.getState().isGenerating).toBe(true);

    useGenerationStore.getState().setGenerating(false);
    expect(useGenerationStore.getState().isGenerating).toBe(false);
  });

  it('resets all state', () => {
    useGenerationStore.getState().setActiveJob({ id: 'job-1' } as never);
    useGenerationStore.getState().updateProgress({
      totalSections: 5, completedSections: 2, chapters: {},
    });
    useGenerationStore.getState().updateSectionStatus('sec-1', 'validated');
    useGenerationStore.getState().setGenerating(true);

    useGenerationStore.getState().reset();

    const state = useGenerationStore.getState();
    expect(state.activeJob).toBeNull();
    expect(state.jobProgress).toBeNull();
    expect(state.sectionStatuses).toEqual({});
    expect(state.isGenerating).toBe(false);
  });
});

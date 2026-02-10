'use client';

import { useCallback } from 'react';
import { useGenerationStore } from '@/lib/stores/generation-store';
import { useJobPolling } from './use-job-polling';
import { api } from '@/lib/utils/api-client';
import type { Job } from '@/types/database';

export function useGeneration(documentId: string | null) {
  const {
    activeJob,
    jobProgress,
    sectionStatuses,
    setActiveJob,
    reset,
  } = useGenerationStore();

  // Polling hook directly updates the generation store
  useJobPolling(activeJob?.id ?? null);

  const startGeneration = useCallback(
    async (kind: 'plan' | 'generate' | 'regenerate' | 'review' = 'generate') => {
      if (!documentId) return null;

      const { data, error } = await api.post<Job>('/jobs', {
        document_id: documentId,
        kind,
      });

      if (error) {
        console.error('Failed to start generation:', error);
        return null;
      }

      if (data) {
        setActiveJob(data);
      }
      return data;
    },
    [documentId, setActiveJob]
  );

  const cancelGeneration = useCallback(async () => {
    if (!activeJob?.id) return;

    const { error } = await api.post(`/jobs/${activeJob.id}`, {
      action: 'cancel',
    });

    if (error) {
      console.error('Failed to cancel job:', error);
    }
  }, [activeJob]);

  const isGenerating = activeJob?.status === 'running';
  const isComplete = activeJob?.status === 'completed';
  const isFailed = activeJob?.status === 'failed';
  const isCancelled = activeJob?.status === 'cancelled';

  return {
    activeJob,
    progress: jobProgress,
    sectionStatuses,
    isGenerating,
    isComplete,
    isFailed,
    isCancelled,
    startGeneration,
    cancelGeneration,
    clearGeneration: reset,
  };
}

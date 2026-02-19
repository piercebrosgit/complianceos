'use client';

import { useEffect, useRef } from 'react';
import { useGenerationStore } from '@/lib/stores/generation-store';
import { LIMITS } from '@/lib/constants/limits';

export function useJobPolling(jobId: string | null) {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { setActiveJob, updateProgress, updateSectionStatus, setGenerating } =
    useGenerationStore();

  useEffect(() => {
    if (!jobId) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const controller = new AbortController();

    async function poll() {
      try {
        const res = await fetch(`/api/v1/jobs?job_id=${jobId}`, {
          signal: controller.signal,
        });
        const { data } = await res.json();
        if (controller.signal.aborted) return;
        if (!data || data.length === 0) return;

        const job = data[0];
        setActiveJob(job);

        if (job.progress) {
          updateProgress(job.progress);
        }

        // Update section statuses from job steps
        if (job.job_steps) {
          for (const step of job.job_steps) {
            if (step.section_id) {
              const statusMap: Record<string, string> = {
                pending: 'queued',
                running: 'running',
                completed: 'validated',
                failed: 'failed',
              };
              updateSectionStatus(
                step.section_id,
                (statusMap[step.status] ?? 'planned') as Parameters<
                  typeof updateSectionStatus
                >[1]
              );
            }
          }
        }

        const isActive = job.status === 'pending' || job.status === 'running';
        setGenerating(isActive);

        if (!isActive && intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      } catch {
        // Silently fail polling (includes AbortError)
      }
    }

    // Initial poll
    poll();

    // Start interval
    intervalRef.current = setInterval(poll, LIMITS.JOB_POLL_INTERVAL_MS);

    return () => {
      controller.abort();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [jobId, setActiveJob, updateProgress, updateSectionStatus, setGenerating]);
}

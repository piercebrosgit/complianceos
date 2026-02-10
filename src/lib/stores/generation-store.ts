'use client';

import { create } from 'zustand';
import type { Job } from '@/types/database';
import type { JobProgress, SectionRuntimeStatus } from '@/types/generation';

interface GenerationStore {
  activeJob: Job | null;
  jobProgress: JobProgress | null;
  sectionStatuses: Record<string, SectionRuntimeStatus>;
  isGenerating: boolean;

  setActiveJob: (job: Job | null) => void;
  updateProgress: (progress: JobProgress) => void;
  updateSectionStatus: (sectionId: string, status: SectionRuntimeStatus) => void;
  setGenerating: (generating: boolean) => void;
  reset: () => void;
}

const initialState = {
  activeJob: null,
  jobProgress: null,
  sectionStatuses: {} as Record<string, SectionRuntimeStatus>,
  isGenerating: false,
};

export const useGenerationStore = create<GenerationStore>()((set) => ({
  ...initialState,

  setActiveJob: (job) => set({ activeJob: job }),
  updateProgress: (progress) => set({ jobProgress: progress }),
  updateSectionStatus: (sectionId, status) =>
    set((state) => ({
      sectionStatuses: { ...state.sectionStatuses, [sectionId]: status },
    })),
  setGenerating: (generating) => set({ isGenerating: generating }),
  reset: () => set(initialState),
}));

'use client';

import { create } from 'zustand';
import type { RiskEntry, RiskSnapshot, HeatmapCell } from '@/types/risk';

interface RiskStore {
  risks: RiskEntry[];
  snapshots: RiskSnapshot[];
  heatmapData: HeatmapCell[];

  isLoading: boolean;
  error: string | null;

  categoryFilter: string[];
  statusFilter: string[];

  setRisks: (risks: RiskEntry[]) => void;
  updateRisk: (id: string, updates: Partial<RiskEntry>) => void;
  addRisk: (risk: RiskEntry) => void;
  removeRisk: (id: string) => void;
  setSnapshots: (snapshots: RiskSnapshot[]) => void;
  setHeatmapData: (data: HeatmapCell[]) => void;
  setCategoryFilter: (categories: string[]) => void;
  setStatusFilter: (statuses: string[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  risks: [],
  snapshots: [],
  heatmapData: [],
  isLoading: false,
  error: null,
  categoryFilter: [],
  statusFilter: [],
};

export const useRiskStore = create<RiskStore>()((set) => ({
  ...initialState,

  setRisks: (risks) => set({ risks }),
  updateRisk: (id, updates) =>
    set((state) => ({
      risks: state.risks.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    })),
  addRisk: (risk) => set((state) => ({ risks: [risk, ...state.risks] })),
  removeRisk: (id) =>
    set((state) => ({
      risks: state.risks.filter((r) => r.id !== id),
    })),
  setSnapshots: (snapshots) => set({ snapshots }),
  setHeatmapData: (heatmapData) => set({ heatmapData }),
  setCategoryFilter: (categories) => set({ categoryFilter: categories }),
  setStatusFilter: (statuses) => set({ statusFilter: statuses }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));

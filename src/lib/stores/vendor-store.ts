'use client';

import { create } from 'zustand';
import type { Vendor, VendorAssessment } from '@/types/vendor';

interface VendorStore {
  currentVendor: Vendor | null;
  vendors: Vendor[];
  assessments: VendorAssessment[];

  isLoading: boolean;
  error: string | null;

  categoryFilter: string[];
  criticalityFilter: string[];
  statusFilter: string[];

  setCurrentVendor: (vendor: Vendor | null) => void;
  setVendors: (vendors: Vendor[]) => void;
  setAssessments: (assessments: VendorAssessment[]) => void;
  updateVendor: (id: string, updates: Partial<Vendor>) => void;
  addVendor: (vendor: Vendor) => void;
  removeVendor: (id: string) => void;
  updateAssessment: (id: string, updates: Partial<VendorAssessment>) => void;
  addAssessment: (assessment: VendorAssessment) => void;
  setCategoryFilter: (categories: string[]) => void;
  setCriticalityFilter: (criticalities: string[]) => void;
  setStatusFilter: (statuses: string[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  currentVendor: null,
  vendors: [],
  assessments: [],
  isLoading: false,
  error: null,
  categoryFilter: [],
  criticalityFilter: [],
  statusFilter: [],
};

export const useVendorStore = create<VendorStore>()((set) => ({
  ...initialState,

  setCurrentVendor: (vendor) => set({ currentVendor: vendor }),
  setVendors: (vendors) => set({ vendors }),
  setAssessments: (assessments) => set({ assessments }),
  updateVendor: (id, updates) =>
    set((state) => ({
      vendors: state.vendors.map((v) => (v.id === id ? { ...v, ...updates } : v)),
      currentVendor: state.currentVendor?.id === id ? { ...state.currentVendor, ...updates } : state.currentVendor,
    })),
  addVendor: (vendor) => set((state) => ({ vendors: [vendor, ...state.vendors] })),
  removeVendor: (id) =>
    set((state) => ({
      vendors: state.vendors.filter((v) => v.id !== id),
      currentVendor: state.currentVendor?.id === id ? null : state.currentVendor,
    })),
  updateAssessment: (id, updates) =>
    set((state) => ({
      assessments: state.assessments.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    })),
  addAssessment: (assessment) => set((state) => ({ assessments: [assessment, ...state.assessments] })),
  setCategoryFilter: (categories) => set({ categoryFilter: categories }),
  setCriticalityFilter: (criticalities) => set({ criticalityFilter: criticalities }),
  setStatusFilter: (statuses) => set({ statusFilter: statuses }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));

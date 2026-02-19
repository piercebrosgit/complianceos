'use client';

import { create } from 'zustand';
import type { Policy, PolicyDocument, PolicyReview, Department } from '@/types/policy';
import type { ChangeImpact } from '@/types/change';

interface PolicyStore {
  // Current policy state
  currentPolicy: Policy | null;
  policies: Policy[];
  departments: Department[];
  policyDocuments: PolicyDocument[];
  reviews: PolicyReview[];
  changeImpacts: ChangeImpact[];

  // Generation tracking
  generatingPolicies: string[];

  // Loading/error
  isLoading: boolean;
  error: string | null;

  // Filters
  statusFilter: string[];
  departmentFilter: string[];
  domainFilter: string[];

  // Actions
  setCurrentPolicy: (policy: Policy | null) => void;
  setPolicies: (policies: Policy[]) => void;
  setDepartments: (departments: Department[]) => void;
  setPolicyDocuments: (docs: PolicyDocument[]) => void;
  setReviews: (reviews: PolicyReview[]) => void;
  setChangeImpacts: (impacts: ChangeImpact[]) => void;
  updatePolicy: (id: string, updates: Partial<Policy>) => void;
  addPolicy: (policy: Policy) => void;
  removePolicy: (id: string) => void;
  startGenerating: (policyId: string) => void;
  stopGenerating: (policyId: string) => void;
  setStatusFilter: (statuses: string[]) => void;
  setDepartmentFilter: (depts: string[]) => void;
  setDomainFilter: (domains: string[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  currentPolicy: null,
  policies: [],
  departments: [],
  policyDocuments: [],
  reviews: [],
  changeImpacts: [],
  generatingPolicies: [] as string[],
  isLoading: false,
  error: null,
  statusFilter: [],
  departmentFilter: [],
  domainFilter: [],
};

export const usePolicyStore = create<PolicyStore>()((set) => ({
  ...initialState,

  setCurrentPolicy: (policy) => set({ currentPolicy: policy }),
  setPolicies: (policies) => set({ policies }),
  setDepartments: (departments) => set({ departments }),
  setPolicyDocuments: (docs) => set({ policyDocuments: docs }),
  setReviews: (reviews) => set({ reviews }),
  setChangeImpacts: (impacts) => set({ changeImpacts: impacts }),
  updatePolicy: (id, updates) =>
    set((state) => ({
      policies: state.policies.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      currentPolicy: state.currentPolicy?.id === id ? { ...state.currentPolicy, ...updates } : state.currentPolicy,
    })),
  addPolicy: (policy) => set((state) => ({ policies: [policy, ...state.policies] })),
  removePolicy: (id) =>
    set((state) => ({
      policies: state.policies.filter((p) => p.id !== id),
      currentPolicy: state.currentPolicy?.id === id ? null : state.currentPolicy,
    })),
  startGenerating: (policyId) =>
    set((state) => ({
      generatingPolicies: state.generatingPolicies.includes(policyId)
        ? state.generatingPolicies
        : [...state.generatingPolicies, policyId],
    })),
  stopGenerating: (policyId) =>
    set((state) => ({
      generatingPolicies: state.generatingPolicies.filter((id) => id !== policyId),
    })),
  setStatusFilter: (statuses) => set({ statusFilter: statuses }),
  setDepartmentFilter: (depts) => set({ departmentFilter: depts }),
  setDomainFilter: (domains) => set({ domainFilter: domains }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));

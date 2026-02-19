'use client';

import { create } from 'zustand';
import type { Contract, ContractClause, ContractComparison } from '@/types/contract';

interface ContractStore {
  // Current contract state
  currentContract: Contract | null;
  contracts: Contract[];
  clauses: ContractClause[];
  comparisons: ContractComparison[];

  // Loading/error
  isLoading: boolean;
  error: string | null;

  // Filters
  typeFilter: string[];
  statusFilter: string[];

  // Actions
  setCurrentContract: (contract: Contract | null) => void;
  setContracts: (contracts: Contract[]) => void;
  setClauses: (clauses: ContractClause[]) => void;
  setComparisons: (comparisons: ContractComparison[]) => void;
  updateContract: (id: string, updates: Partial<Contract>) => void;
  addContract: (contract: Contract) => void;
  removeContract: (id: string) => void;
  updateClause: (id: string, updates: Partial<ContractClause>) => void;
  addClause: (clause: ContractClause) => void;
  addComparison: (comparison: ContractComparison) => void;
  setTypeFilter: (types: string[]) => void;
  setStatusFilter: (statuses: string[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  currentContract: null,
  contracts: [],
  clauses: [],
  comparisons: [],
  isLoading: false,
  error: null,
  typeFilter: [],
  statusFilter: [],
};

export const useContractStore = create<ContractStore>()((set) => ({
  ...initialState,

  setCurrentContract: (contract) => set({ currentContract: contract }),
  setContracts: (contracts) => set({ contracts }),
  setClauses: (clauses) => set({ clauses }),
  setComparisons: (comparisons) => set({ comparisons }),
  updateContract: (id, updates) =>
    set((state) => ({
      contracts: state.contracts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      currentContract: state.currentContract?.id === id ? { ...state.currentContract, ...updates } : state.currentContract,
    })),
  addContract: (contract) => set((state) => ({ contracts: [contract, ...state.contracts] })),
  removeContract: (id) =>
    set((state) => ({
      contracts: state.contracts.filter((c) => c.id !== id),
      currentContract: state.currentContract?.id === id ? null : state.currentContract,
    })),
  updateClause: (id, updates) =>
    set((state) => ({
      clauses: state.clauses.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    })),
  addClause: (clause) => set((state) => ({ clauses: [...state.clauses, clause] })),
  addComparison: (comparison) => set((state) => ({ comparisons: [comparison, ...state.comparisons] })),
  setTypeFilter: (types) => set({ typeFilter: types }),
  setStatusFilter: (statuses) => set({ statusFilter: statuses }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));

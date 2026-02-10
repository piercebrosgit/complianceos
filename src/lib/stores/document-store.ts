'use client';

import { create } from 'zustand';
import type { Document, DocumentSection, DocumentFact, DocumentStateObject } from '@/types/database';
import type { SectionVersion } from '@/types/database';

interface DocumentStore {
  currentDocument: Document | null;
  sections: DocumentSection[];
  facts: DocumentFact[];
  dso: DocumentStateObject | null;
  versions: SectionVersion[];
  isLoading: boolean;
  error: string | null;

  // Document actions
  setDocument: (doc: Document | null) => void;

  // Section actions
  setSections: (sections: DocumentSection[]) => void;
  addSection: (section: DocumentSection) => void;
  updateSection: (id: string, updates: Partial<DocumentSection>) => void;
  removeSection: (id: string) => void;

  // Fact actions
  setFacts: (facts: DocumentFact[]) => void;
  addFact: (fact: DocumentFact) => void;
  updateFact: (id: string, updates: Partial<DocumentFact>) => void;
  removeFact: (id: string) => void;

  // DSO actions
  setDSO: (dso: DocumentStateObject | null) => void;

  // Version actions
  setVersions: (versions: SectionVersion[]) => void;

  // State actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  currentDocument: null,
  sections: [],
  facts: [],
  dso: null,
  versions: [],
  isLoading: false,
  error: null,
};

export const useDocumentStore = create<DocumentStore>()((set) => ({
  ...initialState,

  setDocument: (doc) => set({ currentDocument: doc }),

  setSections: (sections) => set({ sections }),
  addSection: (section) => set((state) => ({ sections: [...state.sections, section] })),
  updateSection: (id, updates) =>
    set((state) => ({
      sections: state.sections.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })),
  removeSection: (id) =>
    set((state) => ({ sections: state.sections.filter((s) => s.id !== id) })),

  setFacts: (facts) => set({ facts }),
  addFact: (fact) => set((state) => ({ facts: [...state.facts, fact] })),
  updateFact: (id, updates) =>
    set((state) => ({
      facts: state.facts.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    })),
  removeFact: (id) =>
    set((state) => ({ facts: state.facts.filter((f) => f.id !== id) })),

  setDSO: (dso) => set({ dso }),
  setVersions: (versions) => set({ versions }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));

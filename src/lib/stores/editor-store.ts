'use client';

import { create } from 'zustand';

export interface ValidationSectionSummary {
  errors: number;
  warnings: number;
}

export interface ValidationCheckResult {
  name: string;
  passed: boolean;
  severity: string;
  message: string;
  details?: unknown;
}

export interface ValidationPerSection {
  sectionId: string;
  sectionTitle: string;
  checks: ValidationCheckResult[];
}

export interface ValidationResults {
  perSection: ValidationPerSection[];
  documentLevel: ValidationCheckResult[];
}

interface EditorStore {
  activeSection: string | null;
  isEditable: boolean;
  selectedText: string;
  sideBySideMode: boolean;
  compareVersions: { left: string; right: string } | null;
  sourceViewMode: 'rich' | 'source';
  validationSummary: { perSection: Map<string, ValidationSectionSummary> } | null;
  validationResults: ValidationResults | null;
  highlightTarget: { sectionId: string; searchText?: string } | null;

  setSourceViewMode: (mode: 'rich' | 'source') => void;
  setActiveSection: (id: string | null) => void;
  setEditable: (editable: boolean) => void;
  setSelectedText: (text: string) => void;
  toggleSideBySide: () => void;
  setCompareVersions: (versions: { left: string; right: string } | null) => void;
  setValidationSummary: (summary: { perSection: Map<string, ValidationSectionSummary> } | null) => void;
  setValidationResults: (results: ValidationResults | null) => void;
  setHighlightTarget: (target: { sectionId: string; searchText?: string } | null) => void;
  reset: () => void;
}

const initialState = {
  activeSection: null,
  isEditable: true,
  selectedText: '',
  sideBySideMode: false,
  compareVersions: null,
  sourceViewMode: 'rich' as const,
  validationSummary: null,
  validationResults: null,
  highlightTarget: null,
};

export const useEditorStore = create<EditorStore>()((set) => ({
  ...initialState,

  setSourceViewMode: (mode) => set({ sourceViewMode: mode }),
  setActiveSection: (id) => set({ activeSection: id }),
  setEditable: (editable) => set({ isEditable: editable }),
  setSelectedText: (text) => set({ selectedText: text }),
  toggleSideBySide: () => set((state) => ({ sideBySideMode: !state.sideBySideMode })),
  setCompareVersions: (versions) => set({ compareVersions: versions }),
  setValidationSummary: (summary) => set({ validationSummary: summary }),
  setValidationResults: (results) => set({ validationResults: results }),
  setHighlightTarget: (target) => set({ highlightTarget: target }),
  reset: () => set(initialState),
}));

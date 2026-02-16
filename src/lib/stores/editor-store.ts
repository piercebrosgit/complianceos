'use client';

import { create } from 'zustand';

export interface ValidationSectionSummary {
  errors: number;
  warnings: number;
}

interface EditorStore {
  activeSection: string | null;
  isEditable: boolean;
  showAIBar: boolean;
  aiBarPosition: { top: number; left: number } | null;
  selectedText: string;
  sideBySideMode: boolean;
  compareVersions: { left: string; right: string } | null;
  validationSummary: { perSection: Map<string, ValidationSectionSummary> } | null;

  setActiveSection: (id: string | null) => void;
  setEditable: (editable: boolean) => void;
  showAI: (position: { top: number; left: number }, text: string) => void;
  hideAI: () => void;
  setSelectedText: (text: string) => void;
  toggleSideBySide: () => void;
  setCompareVersions: (versions: { left: string; right: string } | null) => void;
  setValidationSummary: (summary: { perSection: Map<string, ValidationSectionSummary> } | null) => void;
  reset: () => void;
}

const initialState = {
  activeSection: null,
  isEditable: true,
  showAIBar: false,
  aiBarPosition: null,
  selectedText: '',
  sideBySideMode: false,
  compareVersions: null,
  validationSummary: null,
};

export const useEditorStore = create<EditorStore>()((set) => ({
  ...initialState,

  setActiveSection: (id) => set({ activeSection: id }),
  setEditable: (editable) => set({ isEditable: editable }),
  showAI: (position, text) =>
    set({ showAIBar: true, aiBarPosition: position, selectedText: text }),
  hideAI: () =>
    set({ showAIBar: false, aiBarPosition: null, selectedText: '' }),
  setSelectedText: (text) => set({ selectedText: text }),
  toggleSideBySide: () => set((state) => ({ sideBySideMode: !state.sideBySideMode })),
  setCompareVersions: (versions) => set({ compareVersions: versions }),
  setValidationSummary: (summary) => set({ validationSummary: summary }),
  reset: () => set(initialState),
}));

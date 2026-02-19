'use client';

import { create } from 'zustand';
import type { Editor } from '@tiptap/react';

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
  editor: Editor | null;
  documentId: string | null;
  activeSection: string | null;
  isEditable: boolean;
  selectedText: string;
  sideBySideMode: boolean;
  compareVersions: { left: string; right: string } | null;
  sourceViewMode: 'rich' | 'source';
  validationSummary: { perSection: Record<string, ValidationSectionSummary> } | null;
  validationResults: ValidationResults | null;
  highlightTarget: { sectionId: string; searchText?: string } | null;

  setEditor: (editor: Editor | null) => void;
  setDocumentId: (id: string | null) => void;
  setSourceViewMode: (mode: 'rich' | 'source') => void;
  setActiveSection: (id: string | null) => void;
  setEditable: (editable: boolean) => void;
  setSelectedText: (text: string) => void;
  toggleSideBySide: () => void;
  setCompareVersions: (versions: { left: string; right: string } | null) => void;
  setValidationSummary: (summary: { perSection: Record<string, ValidationSectionSummary> } | null) => void;
  setValidationResults: (results: ValidationResults | null) => void;
  setHighlightTarget: (target: { sectionId: string; searchText?: string } | null) => void;
  reset: () => void;
}

const initialState = {
  editor: null as Editor | null,
  documentId: null as string | null,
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

  setEditor: (editor) => set({ editor }),
  setDocumentId: (id) => set({ documentId: id }),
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

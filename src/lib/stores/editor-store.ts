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

export type EditorSlotId = 'primary' | 'secondary';

export interface SlotState {
  editor: Editor | null;
  documentId: string | null;
  activeSection: string | null;
  isEditable: boolean;
  selectedText: string;
  sourceViewMode: 'rich' | 'source';
  sideBySideMode: boolean;
  compareVersions: { left: string; right: string } | null;
}

const initialSlotState: SlotState = {
  editor: null,
  documentId: null,
  activeSection: null,
  isEditable: true,
  selectedText: '',
  sourceViewMode: 'rich',
  sideBySideMode: false,
  compareVersions: null,
};

export interface PendingEditDiff {
  sectionId: string;
  activeContent: string;
  pendingContent: string;
}

interface EditorStore {
  // Slot state
  primary: SlotState;
  secondary: SlotState;
  activeSlot: EditorSlotId;

  // Shared state
  syncScroll: boolean;
  comparisonMode: boolean;
  companionVisible: boolean;
  companionMode: 'editor' | 'aiAssist';
  validationSummary: { perSection: Record<string, ValidationSectionSummary> } | null;
  validationResults: ValidationResults | null;
  highlightTarget: { sectionId: string; searchText?: string } | null;
  reviewEdits: boolean;
  pendingEditDiffs: PendingEditDiff[] | null;
  refreshSignal: number;

  // Slot setters
  setSlotEditor: (slot: EditorSlotId, editor: Editor | null) => void;
  setSlotDocumentId: (slot: EditorSlotId, id: string | null) => void;
  setSlotActiveSection: (slot: EditorSlotId, id: string | null) => void;
  setSlotEditable: (slot: EditorSlotId, editable: boolean) => void;
  setSlotSelectedText: (slot: EditorSlotId, text: string) => void;
  setSlotSourceViewMode: (slot: EditorSlotId, mode: 'rich' | 'source') => void;
  setSlotSideBySideMode: (slot: EditorSlotId, enabled: boolean) => void;
  setSlotCompareVersions: (slot: EditorSlotId, versions: { left: string; right: string } | null) => void;

  // Active slot
  setActiveSlot: (slot: EditorSlotId) => void;

  // Shared setters
  setSyncScroll: (enabled: boolean) => void;
  setComparisonMode: (enabled: boolean) => void;
  setCompanionVisible: (visible: boolean) => void;
  setCompanionMode: (mode: 'editor' | 'aiAssist') => void;
  setValidationSummary: (summary: { perSection: Record<string, ValidationSectionSummary> } | null) => void;
  setValidationResults: (results: ValidationResults | null) => void;
  setHighlightTarget: (target: { sectionId: string; searchText?: string } | null) => void;
  setReviewEdits: (enabled: boolean) => void;
  setPendingEditDiffs: (diffs: PendingEditDiff[] | null) => void;
  triggerRefresh: () => void;

  // Backward-compat: delegate to primary slot
  editor: Editor | null;
  documentId: string | null;
  activeSection: string | null;
  isEditable: boolean;
  selectedText: string;
  sideBySideMode: boolean;
  compareVersions: { left: string; right: string } | null;
  sourceViewMode: 'rich' | 'source';

  setEditor: (editor: Editor | null) => void;
  setDocumentId: (id: string | null) => void;
  setSourceViewMode: (mode: 'rich' | 'source') => void;
  setActiveSection: (id: string | null) => void;
  setEditable: (editable: boolean) => void;
  setSelectedText: (text: string) => void;
  toggleSideBySide: () => void;
  setCompareVersions: (versions: { left: string; right: string } | null) => void;

  reset: () => void;
}

const initialSharedState = {
  syncScroll: false,
  comparisonMode: false,
  companionVisible: false,
  companionMode: 'editor' as 'editor' | 'aiAssist',
  validationSummary: null as { perSection: Record<string, ValidationSectionSummary> } | null,
  validationResults: null as ValidationResults | null,
  highlightTarget: null as { sectionId: string; searchText?: string } | null,
  reviewEdits: false,
  pendingEditDiffs: null as PendingEditDiff[] | null,
  refreshSignal: 0,
};

export const useEditorStore = create<EditorStore>()((set, get) => ({
  // Slot state
  primary: { ...initialSlotState },
  secondary: { ...initialSlotState },
  activeSlot: 'primary' as EditorSlotId,

  // Shared state
  ...initialSharedState,

  // Backward-compat getters (delegated via get() in selectors, but Zustand
  // needs concrete fields for the flat shape — we compute them on every set)
  editor: null,
  documentId: null,
  activeSection: null,
  isEditable: true,
  selectedText: '',
  sideBySideMode: false,
  compareVersions: null,
  sourceViewMode: 'rich' as const,

  // Slot setters
  setSlotEditor: (slot, editor) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], editor } };
      if (slot === 'primary') Object.assign(updated, { editor });
      return updated;
    }),
  setSlotDocumentId: (slot, id) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], documentId: id } };
      if (slot === 'primary') Object.assign(updated, { documentId: id });
      return updated;
    }),
  setSlotActiveSection: (slot, id) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], activeSection: id } };
      if (slot === 'primary') Object.assign(updated, { activeSection: id });
      return updated;
    }),
  setSlotEditable: (slot, editable) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], isEditable: editable } };
      if (slot === 'primary') Object.assign(updated, { isEditable: editable });
      return updated;
    }),
  setSlotSelectedText: (slot, text) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], selectedText: text } };
      if (slot === 'primary') Object.assign(updated, { selectedText: text });
      return updated;
    }),
  setSlotSourceViewMode: (slot, mode) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], sourceViewMode: mode } };
      if (slot === 'primary') Object.assign(updated, { sourceViewMode: mode });
      return updated;
    }),
  setSlotSideBySideMode: (slot, enabled) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], sideBySideMode: enabled } };
      if (slot === 'primary') Object.assign(updated, { sideBySideMode: enabled });
      return updated;
    }),
  setSlotCompareVersions: (slot, versions) =>
    set((state) => {
      const updated = { [slot]: { ...state[slot], compareVersions: versions } };
      if (slot === 'primary') Object.assign(updated, { compareVersions: versions });
      return updated;
    }),

  // Active slot
  setActiveSlot: (slot) => set({ activeSlot: slot }),

  // Shared setters
  setSyncScroll: (enabled) => set({ syncScroll: enabled }),
  setComparisonMode: (enabled) => set({ comparisonMode: enabled }),
  setCompanionVisible: (visible) => set({ companionVisible: visible }),
  setCompanionMode: (mode) => set({ companionMode: mode }),
  setValidationSummary: (summary) => set({ validationSummary: summary }),
  setValidationResults: (results) => set({ validationResults: results }),
  setHighlightTarget: (target) => set({ highlightTarget: target }),
  setReviewEdits: (enabled) => set({ reviewEdits: enabled }),
  setPendingEditDiffs: (diffs) => set({ pendingEditDiffs: diffs }),
  triggerRefresh: () => set((state) => ({ refreshSignal: state.refreshSignal + 1 })),

  // Backward-compat setters — delegate to primary slot
  setEditor: (editor) =>
    set((state) => ({
      primary: { ...state.primary, editor },
      editor,
    })),
  setDocumentId: (id) =>
    set((state) => ({
      primary: { ...state.primary, documentId: id },
      documentId: id,
    })),
  setSourceViewMode: (mode) =>
    set((state) => ({
      primary: { ...state.primary, sourceViewMode: mode },
      sourceViewMode: mode,
    })),
  setActiveSection: (id) =>
    set((state) => ({
      primary: { ...state.primary, activeSection: id },
      activeSection: id,
    })),
  setEditable: (editable) =>
    set((state) => ({
      primary: { ...state.primary, isEditable: editable },
      isEditable: editable,
    })),
  setSelectedText: (text) =>
    set((state) => ({
      primary: { ...state.primary, selectedText: text },
      selectedText: text,
    })),
  toggleSideBySide: () =>
    set((state) => ({
      primary: { ...state.primary, sideBySideMode: !state.primary.sideBySideMode },
      sideBySideMode: !state.primary.sideBySideMode,
    })),
  setCompareVersions: (versions) =>
    set((state) => ({
      primary: { ...state.primary, compareVersions: versions },
      compareVersions: versions,
    })),

  reset: () =>
    set({
      primary: { ...initialSlotState },
      secondary: { ...initialSlotState },
      activeSlot: 'primary' as EditorSlotId,
      ...initialSharedState,
      // Backward-compat flat fields
      editor: null,
      documentId: null,
      activeSection: null,
      isEditable: true,
      selectedText: '',
      sideBySideMode: false,
      compareVersions: null,
      sourceViewMode: 'rich' as const,
    }),
}));

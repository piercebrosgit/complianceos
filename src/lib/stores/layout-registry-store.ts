import { create } from 'zustand';
import type { LucideIcon } from 'lucide-react';

export interface WidgetDefinition {
  id: string;
  label: string;
  icon: LucideIcon;
  defaultPosition: { referencePanel: string; direction: string };
  alwaysVisible?: boolean;
}

interface LayoutRegistryState {
  pageId: string | null;
  presets: { id: string; label: string }[];
  widgets: WidgetDefinition[];
  visibleWidgets: Set<string>;
  // Callbacks (set by page, called by sidebar)
  onSwitchPreset: ((id: string) => void) | null;
  onToggleWidget: ((id: string, visible: boolean) => void) | null;
  onSavePreset: ((name: string) => void) | null;
  onLoadPreset: ((name: string) => void) | null;
  onDeletePreset: ((name: string) => void) | null;
  getNamedPresets: (() => string[]) | null;
  // Actions
  registerPage: (config: {
    pageId: string;
    presets: { id: string; label: string }[];
    widgets: WidgetDefinition[];
    onSwitchPreset: (id: string) => void;
    onToggleWidget: (id: string, visible: boolean) => void;
    onSavePreset: (name: string) => void;
    onLoadPreset: (name: string) => void;
    onDeletePreset: (name: string) => void;
    getNamedPresets: () => string[];
  }) => void;
  unregisterPage: (pageId: string) => void;
  setVisibleWidgets: (ids: Set<string>) => void;
}

export const useLayoutRegistryStore = create<LayoutRegistryState>((set, get) => ({
  pageId: null,
  presets: [],
  widgets: [],
  visibleWidgets: new Set<string>(),
  onSwitchPreset: null,
  onToggleWidget: null,
  onSavePreset: null,
  onLoadPreset: null,
  onDeletePreset: null,
  getNamedPresets: null,

  registerPage: (config) =>
    set({
      pageId: config.pageId,
      presets: config.presets,
      widgets: config.widgets,
      onSwitchPreset: config.onSwitchPreset,
      onToggleWidget: config.onToggleWidget,
      onSavePreset: config.onSavePreset,
      onLoadPreset: config.onLoadPreset,
      onDeletePreset: config.onDeletePreset,
      getNamedPresets: config.getNamedPresets,
    }),

  unregisterPage: (pageId) => {
    if (get().pageId === pageId) {
      set({
        pageId: null,
        presets: [],
        widgets: [],
        visibleWidgets: new Set<string>(),
        onSwitchPreset: null,
        onToggleWidget: null,
        onSavePreset: null,
        onLoadPreset: null,
        onDeletePreset: null,
        getNamedPresets: null,
      });
    }
  },

  setVisibleWidgets: (ids) => set({ visibleWidgets: ids }),
}));

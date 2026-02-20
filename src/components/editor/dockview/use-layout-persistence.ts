'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { DockviewApi } from 'dockview-react';
import { applyDefaultPreset, LAYOUT_PRESETS, type LayoutPresetId } from './layout-presets';

const STORAGE_KEY = 'documentor-dockview-layout';
const PRESETS_KEY = 'documentor-dockview-presets';

interface UseLayoutPersistenceOptions {
  documentId: string | null;
  autoRunValidation?: boolean;
}

export function useLayoutPersistence(opts: UseLayoutPersistenceOptions) {
  const apiRef = useRef<DockviewApi | null>(null);

  const updatePanelParams = useCallback((api: DockviewApi) => {
    for (const panel of api.panels) {
      panel.api.updateParameters({
        documentId: opts.documentId,
        autoRunValidation: opts.autoRunValidation,
      });
    }
  }, [opts.documentId, opts.autoRunValidation]);

  const loadLayout = useCallback((api: DockviewApi) => {
    apiRef.current = api;

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const layout = JSON.parse(saved);
        // Validate saved layout has all required panels (e.g. toolbar added later)
        const savedPanelIds = Object.keys(layout?.panels ?? {});
        if (savedPanelIds.includes('secondaryEditor')) {
          // Stale layout containing removed secondaryEditor panel — discard
          localStorage.removeItem(STORAGE_KEY);
        } else if (savedPanelIds.includes('toolbar')) {
          api.fromJSON(layout);
          updatePanelParams(api);
          return;
        } else {
          // Stale layout missing required panels — discard and use default
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Fall through to default preset
      }
    }

    applyDefaultPreset(api, {
      documentId: opts.documentId,
      autoRunValidation: opts.autoRunValidation,
    });
  }, [opts.documentId, opts.autoRunValidation, updatePanelParams]);

  // Auto-save layout on changes
  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    const disposable = api.onDidLayoutChange(() => {
      try {
        const layout = api.toJSON();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
      } catch {
        // Ignore serialization errors
      }
    });

    return () => disposable.dispose();
  }, []);

  const switchPreset = useCallback((presetId: LayoutPresetId) => {
    const api = apiRef.current;
    if (!api) return;

    const preset = LAYOUT_PRESETS[presetId];
    preset.apply(api, {
      documentId: opts.documentId,
      autoRunValidation: opts.autoRunValidation,
    });
  }, [opts.documentId, opts.autoRunValidation]);

  const saveNamedPreset = useCallback((name: string) => {
    const api = apiRef.current;
    if (!api) return;

    try {
      const layout = api.toJSON();
      const presets = JSON.parse(localStorage.getItem(PRESETS_KEY) || '{}');
      presets[name] = layout;
      localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore errors
    }
  }, []);

  const loadNamedPreset = useCallback((name: string) => {
    const api = apiRef.current;
    if (!api) return;

    try {
      const presets = JSON.parse(localStorage.getItem(PRESETS_KEY) || '{}');
      const layout = presets[name];
      if (layout) {
        const panelIds = Object.keys(layout?.panels ?? {});
        if (panelIds.includes('secondaryEditor')) {
          // Stale preset containing removed secondaryEditor panel — skip
          return;
        }
        api.fromJSON(layout);
        updatePanelParams(api);
      }
    } catch {
      // Ignore errors
    }
  }, [updatePanelParams]);

  const deleteNamedPreset = useCallback((name: string) => {
    try {
      const presets = JSON.parse(localStorage.getItem(PRESETS_KEY) || '{}');
      delete presets[name];
      localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore errors
    }
  }, []);

  const getNamedPresets = useCallback((): string[] => {
    try {
      const presets = JSON.parse(localStorage.getItem(PRESETS_KEY) || '{}');
      return Object.keys(presets);
    } catch {
      return [];
    }
  }, []);

  const setApi = useCallback((api: DockviewApi) => {
    apiRef.current = api;
  }, []);

  return {
    loadLayout,
    switchPreset,
    saveNamedPreset,
    loadNamedPreset,
    deleteNamedPreset,
    getNamedPresets,
    setApi,
    apiRef,
  };
}

'use client';

import { useCallback, useEffect } from 'react';
import { DockviewReact, type DockviewApi, type DockviewReadyEvent } from 'dockview-react';
import { DOCKVIEW_COMPONENTS } from './panel-components';
import { useLayoutPersistence } from './use-layout-persistence';
import { NoCloseTab } from './no-close-tab';
import { WIDGET_DEFINITIONS } from './widget-definitions';
import { MobileFallback } from './mobile-fallback';
import { useIsMobile } from '@/hooks/use-mobile';
import { useGenerationStore } from '@/lib/stores/generation-store';
import { useLayoutRegistryStore } from '@/lib/stores/layout-registry-store';
import { LAYOUT_PRESETS, type LayoutPresetId } from './layout-presets';
import './dockview-theme.css';

interface DockviewEditorLayoutProps {
  documentId: string;
  autoRunValidation?: boolean;
}

export function DockviewEditorLayout({ documentId, autoRunValidation }: DockviewEditorLayoutProps) {
  const isMobile = useIsMobile();
  const registerPage = useLayoutRegistryStore((s) => s.registerPage);
  const unregisterPage = useLayoutRegistryStore((s) => s.unregisterPage);
  const setVisibleWidgets = useLayoutRegistryStore((s) => s.setVisibleWidgets);

  const {
    loadLayout,
    switchPreset,
    saveNamedPreset,
    loadNamedPreset,
    deleteNamedPreset,
    getNamedPresets,
    setApi,
    apiRef,
  } = useLayoutPersistence({ documentId, autoRunValidation });

  const handleToggleWidget = useCallback((widgetId: string, visible: boolean) => {
    const api = apiRef.current;
    if (!api) return;

    if (!visible) {
      const panel = api.getPanel(widgetId);
      if (panel) panel.api.close();
    } else {
      const def = WIDGET_DEFINITIONS.find((w) => w.id === widgetId);
      if (!def) return;
      const refPanel = api.getPanel(def.defaultPosition.referencePanel);
      api.addPanel({
        id: widgetId,
        component: widgetId,
        title: def.label,
        params: { documentId, autoRunValidation },
        position: refPanel
          ? { referencePanel: refPanel, direction: def.defaultPosition.direction as 'within' | 'left' | 'right' | 'above' | 'below' }
          : undefined,
      });
    }
  }, [apiRef, documentId, autoRunValidation]);

  const syncVisibleWidgets = useCallback((api: DockviewApi) => {
    setVisibleWidgets(new Set(api.panels.map((p) => p.id)));
  }, [setVisibleWidgets]);

  const onReady = useCallback((event: DockviewReadyEvent) => {
    setApi(event.api);
    loadLayout(event.api);
    syncVisibleWidgets(event.api);
  }, [setApi, loadLayout, syncVisibleWidgets]);

  // Register with layout registry on mount
  useEffect(() => {
    const presets = (Object.entries(LAYOUT_PRESETS) as [LayoutPresetId, { label: string }][]).map(
      ([id, { label }]) => ({ id, label })
    );

    registerPage({
      pageId: 'document-editor',
      presets,
      widgets: WIDGET_DEFINITIONS,
      onSwitchPreset: (id: string) => switchPreset(id as LayoutPresetId),
      onToggleWidget: handleToggleWidget,
      onSavePreset: saveNamedPreset,
      onLoadPreset: loadNamedPreset,
      onDeletePreset: deleteNamedPreset,
      getNamedPresets,
    });

    return () => unregisterPage('document-editor');
  }, [registerPage, unregisterPage, switchPreset, handleToggleWidget, saveNamedPreset, loadNamedPreset, deleteNamedPreset, getNamedPresets]);

  // Sync visible widgets on layout change
  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    const disposable = api.onDidLayoutChange(() => {
      syncVisibleWidgets(api);
    });

    return () => disposable.dispose();
  }, [apiRef, syncVisibleWidgets]);

  // Auto-activate Jobs tab when generation starts
  const isGenerating = useGenerationStore((s) => s.isGenerating);
  useEffect(() => {
    if (isGenerating && apiRef.current) {
      const jobsPanel = apiRef.current.getPanel('jobStatus');
      if (jobsPanel) {
        jobsPanel.api.setActive();
      }
    }
  }, [isGenerating, apiRef]);

  if (isMobile) {
    return <MobileFallback documentId={documentId} autoRunValidation={autoRunValidation} />;
  }

  return (
    <div className="relative h-full">
      <DockviewReact
        components={DOCKVIEW_COMPONENTS}
        defaultTabComponent={NoCloseTab}
        onReady={onReady}
        theme={{
          name: 'documentor',
          className: 'dv-documentor-theme',
          gap: 8,
        }}
      />
    </div>
  );
}

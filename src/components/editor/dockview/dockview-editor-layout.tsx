'use client';

import { useCallback, useEffect } from 'react';
import { DockviewReact, type DockviewApi, type DockviewReadyEvent } from 'dockview-react';
import { DOCKVIEW_COMPONENTS } from './panel-components';
import { useLayoutPersistence } from './use-layout-persistence';
import { NoCloseTab } from './no-close-tab';
import { WIDGET_DEFINITIONS } from './widget-definitions';
import { MobileFallback } from './mobile-fallback';
import { useIsMobile } from '@/hooks/use-mobile';
import { useLayoutRegistryStore } from '@/lib/stores/layout-registry-store';
import { useEditorStore } from '@/lib/stores/editor-store';
import { LAYOUT_PRESETS, type LayoutPresetId } from './layout-presets';
import { EditorScrollProvider, useEditorScrollContext } from './editor-scroll-context';
import { useSyncScroll } from '@/lib/hooks/use-sync-scroll';
import './dockview-theme.css';

function SyncScrollBridge() {
  const scrollCtx = useEditorScrollContext();
  const syncEnabled = useEditorStore((s) => s.syncScroll);
  const comparisonMode = useEditorStore((s) => s.comparisonMode);

  const primaryRef = comparisonMode
    ? (scrollCtx?.primaryDiffRef ?? { current: null })
    : (scrollCtx?.primaryRef ?? { current: null });
  const secondaryRef = comparisonMode
    ? (scrollCtx?.secondaryDiffRef ?? { current: null })
    : (scrollCtx?.secondaryRef ?? { current: null });

  useSyncScroll(primaryRef, secondaryRef, syncEnabled);
  return null;
}

interface DockviewEditorLayoutProps {
  documentId: string | null;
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

    // Companion is handled by editor store, not dockview
    if (widgetId === 'secondaryEditor') {
      useEditorStore.getState().setCompanionVisible(visible);
      return;
    }

    const def = WIDGET_DEFINITIONS.find((w) => w.id === widgetId);
    if (!def) return;

    if (!visible) {
      const panel = api.getPanel(widgetId);
      if (panel) panel.api.close();
    } else {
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

  // Auto-open Edit Review panel when reviewEdits becomes true
  const reviewEdits = useEditorStore((s) => s.reviewEdits);
  useEffect(() => {
    if (!reviewEdits) return;
    const api = apiRef.current;
    if (!api) return;

    // Open the complianceEditReviewer widget if not already visible
    const existing = api.getPanel('complianceEditReviewer');
    if (!existing) {
      handleToggleWidget('complianceEditReviewer', true);
    } else {
      // If already open, make it active so the user sees it
      existing.api.setActive();
    }
  }, [reviewEdits, apiRef, handleToggleWidget]);

  if (isMobile) {
    return <MobileFallback documentId={documentId} autoRunValidation={autoRunValidation} />;
  }

  return (
    <EditorScrollProvider>
      <SyncScrollBridge />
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
    </EditorScrollProvider>
  );
}

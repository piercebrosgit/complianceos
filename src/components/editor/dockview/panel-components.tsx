'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { IDockviewPanelProps } from 'dockview-react';
import { WidgetWrapper } from './widget-wrapper';
import { OutlineSidebar } from '@/components/editor/outline-sidebar';
import { DocumentEditor } from '@/components/editor/document-editor';
import { ValidationSidebar } from '@/components/validation/validation-sidebar';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { PolicyContextWidget } from './policy-context-widget';
import { ComplianceMappingWidget } from './compliance-mapping-widget';
import { ChangeAlertsWidget } from './change-alerts-widget';
import { ReviewCommentsWidget } from './review-comments-widget';
import { ContractClausesWidget } from './contract-clauses-widget';
import { CompanionPane } from './companion-pane';
import { EditorPanelHeader } from '@/components/editor/editor-panel-header';
import { InlineDiffView } from '@/components/editor/inline-diff-view';
import { DocumentPickerDialog } from '@/components/editor/document-picker-dialog';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useDocument } from '@/lib/hooks/use-document';
import { useEditorScrollContext } from './editor-scroll-context';
import { extractSectionContent } from '@/lib/utils/editor-sections';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';
import type { DocumentOrigin } from '@/types/database';
import type { EditorSlotId } from '@/lib/stores/editor-store';

interface PanelParams {
  documentId: string | null;
  autoRunValidation?: boolean;
  slot?: EditorSlotId;
}

/**
 * Dockview panel params are frozen at creation time. When the user navigates
 * from /editor (no doc) → /editor?doc=xxx, the page pushes the new ID to the
 * store but existing panels still hold params.documentId === null.
 * This helper reads from the store first and falls back to params.
 */
function useEffectiveDocumentId(paramsDocId: string | null): string | null {
  const storeDocId = useEditorStore((s) => s.primary.documentId);
  return storeDocId ?? paramsDocId;
}

function EmptyPanelMessage({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
      {message}
    </div>
  );
}

// --- Toolbar Panel ---
function EditorToolbarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);
  const activeSlot = useEditorStore((s) => s.activeSlot);
  const activeEditor = useEditorStore((s) => s[activeSlot].editor);
  const activeDocId = useEditorStore((s) => s[activeSlot].documentId);
  const effectiveDocId = activeDocId ?? documentId;
  const { document: doc } = useDocument(effectiveDocId);

  return (
    <WidgetWrapper>
      <EditorToolbar
        documentId={effectiveDocId}
        documentTitle={doc?.title ?? 'Document'}
        editor={activeEditor}
      />
    </WidgetWrapper>
  );
}

// --- Outline Panel ---
function OutlineSidebarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);
  const { document: doc, sections } = useDocument(documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  const sectionList = sections.map((s) => ({ id: s.id, title: s.title, depth: s.depth }));

  return (
    <WidgetWrapper>
      <OutlineSidebar sections={sectionList} documentId={documentId} docType={doc?.doc_type} />
    </WidgetWrapper>
  );
}

// --- Document Editor Panel ---
function DocumentEditorPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const { document: doc } = useDocument(documentId);

  const primaryEditor = useEditorStore((s) => s.primary.editor);
  const sourceViewMode = useEditorStore((s) => s.primary.sourceViewMode);
  const comparisonMode = useEditorStore((s) => s.comparisonMode);
  const syncScroll = useEditorStore((s) => s.syncScroll);
  const setSyncScroll = useEditorStore((s) => s.setSyncScroll);
  const setComparisonMode = useEditorStore((s) => s.setComparisonMode);
  const companionVisible = useEditorStore((s) => s.companionVisible);
  const setCompanionVisible = useEditorStore((s) => s.setCompanionVisible);
  const companionMode = useEditorStore((s) => s.companionMode);
  const setCompanionMode = useEditorStore((s) => s.setCompanionMode);

  const scrollCtx = useEditorScrollContext();

  const handleAIAssist = useCallback(() => {
    setCompanionVisible(true);
    setCompanionMode('aiAssist');
  }, [setCompanionVisible, setCompanionMode]);

  const handleSave = useCallback(async () => {
    if (!documentId) return;
    const sections = extractSectionContent();
    if (sections.length === 0) return;

    setSaveState('saving');
    try {
      const { error } = await api.post(`/documents/${documentId}/save`, {
        sections: sections.map((s) => ({
          sectionId: s.sectionId,
          content: s.text,
          contentHtml: s.html,
        })),
        editSource: 'manual',
      });
      if (error) {
        logger.error('Document save failed', { source: 'editor', documentId, error });
        toast.error('Failed to save document', { description: error });
        setSaveState('idle');
        return;
      }
      logger.info('Document saved', { source: 'editor', documentId, sections: sections.length });
      toast.success('Document saved');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2000);
    } catch (err) {
      logger.error('Document save exception', { source: 'editor', documentId, error: err instanceof Error ? err.message : String(err) });
      toast.error('Failed to save document', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
      setSaveState('idle');
    }
  }, [documentId]);

  return (
    <WidgetWrapper>
      <div className="flex h-full min-h-0">
        {/* Primary pane */}
        <div className="flex-1 min-w-0 flex flex-col">
          <EditorPanelHeader
            documentTitle={doc?.title ?? null}
            onOpenDocument={() => setPickerOpen(true)}
            slot="primary"
            sourceViewMode={sourceViewMode}
            onSourceViewToggle={() => {
              const current = useEditorStore.getState().primary.sourceViewMode;
              useEditorStore.getState().setSlotSourceViewMode('primary', current === 'rich' ? 'source' : 'rich');
            }}
            companionVisible={companionVisible}
            onCompanionToggle={() => {
              if (!companionVisible) setCompanionMode('editor');
              setCompanionVisible(!companionVisible);
            }}
            syncScrollEnabled={syncScroll}
            onSyncScrollToggle={() => setSyncScroll(!syncScroll)}
            onCompare={() => setComparisonMode(!comparisonMode)}
            documentId={documentId}
            editor={primaryEditor}
            onImportSuccess={(id) => router.push(`/editor?doc=${id}`)}
            comparisonActive={comparisonMode}
            onSave={handleSave}
            saveState={saveState}
            onAIAssist={handleAIAssist}
            aiAssistActive={companionVisible && companionMode === 'aiAssist'}
          />
          {comparisonMode && <InlineDiffView side="left" />}
          {documentId ? (
            <div
              ref={scrollCtx?.primaryRef}
              className={`flex-1 min-h-0 overflow-y-auto dark:bg-black ${comparisonMode ? 'hidden' : ''}`}
            >
              <DocumentEditor documentId={documentId} />
            </div>
          ) : !comparisonMode && (
            <EmptyPanelMessage message="No document loaded. Click the folder icon above to open a document." />
          )}
        </div>
        {/* Companion pane — 50/50 split via flex-1 */}
        {companionVisible && (
          <div className="flex-1 min-w-0 flex flex-col">
            <CompanionPane documentId={documentId} />
          </div>
        )}
      </div>
      <DocumentPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(id) => router.push(`/editor?doc=${id}`)}
      />
    </WidgetWrapper>
  );
}

// --- Validation Panel ---
function ValidationSidebarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);
  const { autoRunValidation } = params;
  const editor = useEditorStore((s) => s.editor);
  const { document: doc, sections } = useDocument(documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  const origin = (doc?.origin ?? 'created') as DocumentOrigin;
  const sectionList = sections.map((s) => ({ id: s.id, title: s.title }));

  return (
    <WidgetWrapper>
      <ValidationSidebar
        documentId={documentId}
        origin={origin}
        sections={sectionList}
        editor={editor}
        autoRun={autoRunValidation}
        docType={doc?.doc_type}
      />
    </WidgetWrapper>
  );
}

// --- Policy Context Panel ---
function PolicyContextPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <PolicyContextWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Compliance Mapping Panel ---
function ComplianceMappingPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <ComplianceMappingWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Change Alerts Panel ---
function ChangeAlertsPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <ChangeAlertsWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Review Comments Panel ---
function ReviewCommentsPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <ReviewCommentsWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Contract Clauses Panel ---
function ContractClausesPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <ContractClausesWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// Component map for DockviewReact
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const DOCKVIEW_COMPONENTS: Record<string, React.FunctionComponent<IDockviewPanelProps<any>>> = {
  toolbar: EditorToolbarPanel,
  outline: OutlineSidebarPanel,
  editor: DocumentEditorPanel,
  validation: ValidationSidebarPanel,
  policyContext: PolicyContextPanelWidget,
  complianceMapping: ComplianceMappingPanelWidget,
  changeAlerts: ChangeAlertsPanelWidget,
  reviewComments: ReviewCommentsPanelWidget,
  contractClauses: ContractClausesPanelWidget,
};

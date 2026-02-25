'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { IDockviewPanelProps } from 'dockview-react';
import { WidgetWrapper } from './widget-wrapper';
import { OutlineSidebar } from '@/components/editor/outline-sidebar';
import { DocumentEditor } from '@/components/editor/document-editor';
import { FrameworksSidebar } from '@/components/editor/frameworks-sidebar';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { PolicyContextWidget } from './policy-context-widget';
import { ComplianceMappingWidget } from './compliance-mapping-widget';
import { ChangeAlertsWidget } from './change-alerts-widget';
import { ReviewCommentsWidget } from './review-comments-widget';
import { ContractClausesWidget } from './contract-clauses-widget';
import { ComplianceEditReviewerWidget } from './compliance-edit-reviewer-widget';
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
  const { document: doc } = useDocument(documentId);

  const comparisonMode = useEditorStore((s) => s.comparisonMode);
  const syncScroll = useEditorStore((s) => s.syncScroll);
  const setSyncScroll = useEditorStore((s) => s.setSyncScroll);
  const setComparisonMode = useEditorStore((s) => s.setComparisonMode);
  const companionVisible = useEditorStore((s) => s.companionVisible);
  const setCompanionVisible = useEditorStore((s) => s.setCompanionVisible);
  const setCompanionMode = useEditorStore((s) => s.setCompanionMode);

  const scrollCtx = useEditorScrollContext();

  const handleCloseCompanion = useCallback(() => {
    setCompanionVisible(false);
  }, [setCompanionVisible]);

  return (
    <WidgetWrapper>
      <div className="flex h-full min-h-0">
        {/* Primary pane */}
        <div className="flex-1 min-w-0 flex flex-col">
          <EditorPanelHeader
            documentTitle={doc?.title ?? null}
            onOpenDocument={() => setPickerOpen(true)}
            slot="primary"
            companionVisible={companionVisible}
            onCompanionToggle={() => {
              if (!companionVisible) setCompanionMode('editor');
              setCompanionVisible(!companionVisible);
            }}
            syncScrollEnabled={syncScroll}
            onSyncScrollToggle={() => setSyncScroll(!syncScroll)}
            onCompare={() => setComparisonMode(!comparisonMode)}
            documentId={documentId}
            comparisonActive={comparisonMode}
            updatedAt={doc?.updated_at ?? null}
            status={(doc as any)?.status ?? null}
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
            <CompanionPane documentId={documentId} onClose={handleCloseCompanion} />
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

// --- Frameworks / Information Panel (replaces Validation) ---
function FrameworksSidebarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);
  const { document: doc } = useDocument(documentId);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [activateState, setActivateState] = useState<'idle' | 'activating' | 'activated'>('idle');
  const setCompanionVisible = useEditorStore((s) => s.setCompanionVisible);
  const setCompanionMode = useEditorStore((s) => s.setCompanionMode);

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
        toast.error('Failed to save', { description: error });
        setSaveState('idle');
        return;
      }
      toast.success('Saved successfully');
      setSaveState('saved');
      useEditorStore.getState().triggerRefresh();
      setTimeout(() => setSaveState('idle'), 2000);
    } catch (err) {
      toast.error('Failed to save', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
      setSaveState('idle');
    }
  }, [documentId]);

  const handleActivate = useCallback(async () => {
    if (!documentId) return;
    setActivateState('activating');
    try {
      // Save content first
      const sections = extractSectionContent();
      if (sections.length > 0) {
        const { error: saveErr } = await api.post(`/documents/${documentId}/save`, {
          sections: sections.map((s) => ({
            sectionId: s.sectionId,
            content: s.text,
            contentHtml: s.html,
          })),
          editSource: 'manual',
        });
        if (saveErr) {
          toast.error('Failed to save before activating', { description: saveErr });
          setActivateState('idle');
          return;
        }
      }
      // Then set status to active
      const { error } = await api.patch(`/documents/${documentId}`, { status: 'active' });
      if (error) {
        toast.error('Failed to activate', { description: error });
        setActivateState('idle');
        return;
      }
      toast.success('Activated successfully');
      setActivateState('activated');
      useEditorStore.getState().triggerRefresh();
      setTimeout(() => setActivateState('idle'), 3000);
    } catch (err) {
      toast.error('Failed to activate', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
      setActivateState('idle');
    }
  }, [documentId]);

  const handleAIAssist = useCallback(() => {
    setCompanionVisible(true);
    setCompanionMode('aiAssist');
  }, [setCompanionVisible, setCompanionMode]);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <FrameworksSidebar
        documentId={documentId}
        documentTitle={doc?.title}
        policyDomain={(doc as any)?.policy_domain as string | undefined}
        docType={(doc as any)?.doc_type as string | undefined}
        onSave={handleSave}
        saveState={saveState}
        onActivate={handleActivate}
        activateState={activateState}
        onAIAssist={handleAIAssist}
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

// --- Compliance Edit Reviewer Panel ---
function ComplianceEditReviewerPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const documentId = useEffectiveDocumentId(params.documentId);

  if (!documentId) {
    return <WidgetWrapper><EmptyPanelMessage message="No document loaded" /></WidgetWrapper>;
  }

  return (
    <WidgetWrapper>
      <ComplianceEditReviewerWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// Component map for DockviewReact
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const DOCKVIEW_COMPONENTS: Record<string, React.FunctionComponent<IDockviewPanelProps<any>>> = {
  toolbar: EditorToolbarPanel,
  outline: OutlineSidebarPanel,
  editor: DocumentEditorPanel,
  validation: FrameworksSidebarPanel,
  policyContext: PolicyContextPanelWidget,
  complianceMapping: ComplianceMappingPanelWidget,
  changeAlerts: ChangeAlertsPanelWidget,
  reviewComments: ReviewCommentsPanelWidget,
  contractClauses: ContractClausesPanelWidget,
  complianceEditReviewer: ComplianceEditReviewerPanelWidget,
};

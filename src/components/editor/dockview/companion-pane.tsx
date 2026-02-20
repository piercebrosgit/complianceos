'use client';

import { useState, useCallback } from 'react';
import { FolderOpen } from 'lucide-react';
import { EditorPanelHeader } from '@/components/editor/editor-panel-header';
import { InlineDiffView } from '@/components/editor/inline-diff-view';
import { DocumentPickerDialog } from '@/components/editor/document-picker-dialog';
import { SecondaryDocumentEditor } from '@/components/editor/secondary-document-editor';
import { AIAssistPanel } from '@/components/editor/ai-assist-panel';
import { Button } from '@/components/ui/button';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useDocument } from '@/lib/hooks/use-document';
import { useEditorScrollContext } from './editor-scroll-context';
import { extractSectionsFromEditor } from '@/lib/utils/editor-sections';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';

interface CompanionPaneProps {
  documentId: string | null;
}

export function CompanionPane({ documentId }: CompanionPaneProps) {
  const mode = useEditorStore((s) => s.companionMode);
  const setMode = useEditorStore((s) => s.setCompanionMode);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const secondaryDocId = useEditorStore((s) => s.secondary.documentId);
  const secondaryEditor = useEditorStore((s) => s.secondary.editor);
  const sourceViewMode = useEditorStore((s) => s.secondary.sourceViewMode);
  const syncScroll = useEditorStore((s) => s.syncScroll);
  const setSyncScroll = useEditorStore((s) => s.setSyncScroll);
  const comparisonMode = useEditorStore((s) => s.comparisonMode);
  const setComparisonMode = useEditorStore((s) => s.setComparisonMode);

  const { document: doc } = useDocument(secondaryDocId, 'secondary');
  const scrollCtx = useEditorScrollContext();

  const handleSelectDocument = (id: string) => {
    useEditorStore.getState().setSlotDocumentId('secondary', id);
  };

  const handleSave = useCallback(async () => {
    if (!secondaryDocId || !secondaryEditor) return;
    const sections = extractSectionsFromEditor(secondaryEditor);
    if (sections.length === 0) return;

    setSaveState('saving');
    try {
      const { error } = await api.post(`/documents/${secondaryDocId}/save`, {
        sections: sections.map((s) => ({
          sectionId: s.sectionId,
          content: s.text,
          contentHtml: s.html,
        })),
        editSource: 'manual',
      });
      if (error) {
        logger.error('Secondary save failed', { source: 'editor', documentId: secondaryDocId, error });
        toast.error('Failed to save document', { description: error });
        setSaveState('idle');
        return;
      }
      logger.info('Secondary document saved', { source: 'editor', documentId: secondaryDocId, sections: sections.length });
      toast.success('Document saved');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2000);
    } catch (err) {
      logger.error('Secondary save exception', { source: 'editor', documentId: secondaryDocId, error: err instanceof Error ? err.message : String(err) });
      toast.error('Failed to save document', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
      setSaveState('idle');
    }
  }, [secondaryDocId, secondaryEditor]);

  return (
    <div className="flex flex-col h-full border-l">
      <EditorPanelHeader
        documentTitle={doc?.title ?? null}
        onOpenDocument={() => setPickerOpen(true)}
        slot="secondary"
        secondaryMode={mode}
        onSecondaryModeChange={setMode}
        sourceViewMode={sourceViewMode}
        onSourceViewToggle={() => {
          const current = useEditorStore.getState().secondary.sourceViewMode;
          useEditorStore.getState().setSlotSourceViewMode('secondary', current === 'rich' ? 'source' : 'rich');
        }}
        documentId={secondaryDocId}
        editor={secondaryEditor}
        onImportSuccess={(id) => {
          useEditorStore.getState().setSlotDocumentId('secondary', id);
        }}
        comparisonActive={comparisonMode}
        onSave={handleSave}
        saveState={saveState}
      />

      {comparisonMode && <InlineDiffView side="right" />}
      <div
        ref={scrollCtx?.secondaryRef}
        className={`flex-1 min-h-0 overflow-y-auto ${mode === 'editor' ? 'dark:bg-black' : ''} ${comparisonMode ? 'hidden' : ''}`}
      >
        {mode === 'editor' ? (
          secondaryDocId ? (
            <SecondaryDocumentEditor documentId={secondaryDocId} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-4">
              <p className="text-sm text-muted-foreground">
                Open a second document to compare, reference, or edit side-by-side.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setPickerOpen(true)}
              >
                <FolderOpen className="h-4 w-4" />
                Open Document
              </Button>
            </div>
          )
        ) : (
          <AIAssistPanel
            editor={secondaryEditor}
            documentId={secondaryDocId ?? documentId ?? ''}
          />
        )}
      </div>

      <DocumentPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={handleSelectDocument}
      />
    </div>
  );
}

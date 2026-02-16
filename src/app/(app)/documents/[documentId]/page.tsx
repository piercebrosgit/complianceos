'use client';

import { use, useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Editor } from '@tiptap/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { DocumentEditor } from '@/components/editor/document-editor';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { RightPanel } from '@/components/editor/right-panel';
import type { RightPanelTab } from '@/components/editor/right-panel';
import { OutlineSidebar } from '@/components/editor/outline-sidebar';
import { useJobPolling } from '@/lib/hooks/use-job-polling';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useDocument } from '@/lib/hooks/use-document';
import { api } from '@/lib/utils/api-client';

interface Job {
  id: string;
  status: string;
}

function DocumentPageContent({ documentId }: { documentId: string }) {
  const searchParams = useSearchParams();
  const autoRunValidation = searchParams.get('validate') === 'true';

  const [editor, setEditor] = useState<Editor | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>(autoRunValidation ? 'validation' : 'validation');
  const { sideBySideMode } = useEditorStore();
  const { document: doc, sections } = useDocument(documentId);

  const handleEditorReady = useCallback((ed: Editor) => {
    setEditor(ed);
  }, []);

  // Fetch active job for this document
  useEffect(() => {
    async function fetchActiveJob() {
      const { data } = await api.get<Job[]>(`/jobs?document_id=${documentId}`);
      if (data) {
        const active = data.find(
          (j) => j.status === 'pending' || j.status === 'running'
        );
        if (active) setActiveJobId(active.id);
      }
    }
    fetchActiveJob();
  }, [documentId]);

  // Poll the active job for real-time progress
  useJobPolling(activeJobId);

  const origin = doc?.origin ?? 'created';
  const sectionList = sections.map((s) => ({ id: s.id, title: s.title, depth: s.depth }));

  return (
    <div className="flex flex-col h-full -m-4 md:-m-6">
      <EditorToolbar
        documentId={documentId}
        editor={editor}
      />
      <PanelGroup orientation="horizontal" className="flex-1">
        {/* Left panel: Outline sidebar */}
        <Panel
          id="outline"
          defaultSize="15%"
          minSize="10%"
          maxSize="25%"
          collapsible
          className="border-r bg-background"
        >
          <OutlineSidebar sections={sectionList} documentId={documentId} docType={doc?.doc_type} />
        </Panel>

        <PanelResizeHandle className="w-1.5 bg-border hover:bg-primary/50 transition-colors cursor-col-resize" />

        {/* Center panel: Editor */}
        <Panel id="editor" defaultSize="60%" minSize="30%">
          <div className="h-full overflow-y-auto">
            <DocumentEditor documentId={documentId} onEditorReady={handleEditorReady} />
          </div>
        </Panel>

        <PanelResizeHandle className="w-1.5 bg-border hover:bg-primary/50 transition-colors cursor-col-resize" />

        {/* Right panel: Validation + Jobs */}
        <Panel
          id="right"
          defaultSize="25%"
          minSize="15%"
          maxSize="40%"
          collapsible
          className="border-l"
        >
          <RightPanel
            documentId={documentId}
            origin={origin as 'created' | 'uploaded'}
            sections={sectionList}
            editor={editor}
            defaultTab={rightPanelTab}
            autoRunValidation={autoRunValidation}
            docType={doc?.doc_type}
          />
        </Panel>
      </PanelGroup>
    </div>
  );
}

export default function DocumentPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = use(params);
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
      <DocumentPageContent documentId={documentId} />
    </Suspense>
  );
}

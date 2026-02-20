'use client';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { DocumentEditor } from '@/components/editor/document-editor';
import { OutlineSidebar } from '@/components/editor/outline-sidebar';
import { ValidationSidebar } from '@/components/validation/validation-sidebar';
import { AIAssistPanel } from '@/components/editor/ai-assist-panel';
import { JobStatusPanel } from '@/components/jobs/job-status-panel';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useDocument } from '@/lib/hooks/use-document';
import type { DocumentOrigin } from '@/types/database';

interface MobileFallbackProps {
  documentId: string | null;
  autoRunValidation?: boolean;
}

export function MobileFallback({ documentId, autoRunValidation }: MobileFallbackProps) {
  const editor = useEditorStore((s) => s.editor);
  const { document: doc, sections } = useDocument(documentId);
  const origin = (doc?.origin ?? 'created') as DocumentOrigin;
  const sectionList = sections.map((s) => ({ id: s.id, title: s.title, depth: s.depth }));

  if (!documentId) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        No document loaded. Open a document to start editing.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <EditorToolbar documentId={documentId} editor={editor} />
      <Tabs defaultValue="editor" className="flex flex-col flex-1 min-h-0">
        <TabsList className="w-full justify-start rounded-none border-b bg-background px-2">
          <TabsTrigger value="outline" className="text-xs">Outline</TabsTrigger>
          <TabsTrigger value="editor" className="text-xs">Editor</TabsTrigger>
          <TabsTrigger value="validation" className="text-xs">Validation</TabsTrigger>
          <TabsTrigger value="ai" className="text-xs">AI</TabsTrigger>
          <TabsTrigger value="jobs" className="text-xs">Jobs</TabsTrigger>
        </TabsList>
        <TabsContent value="outline" className="flex-1 min-h-0 overflow-hidden mt-0">
          <OutlineSidebar sections={sectionList} documentId={documentId} docType={doc?.doc_type} />
        </TabsContent>
        <TabsContent value="editor" className="flex-1 min-h-0 overflow-y-auto mt-0 dark:bg-black">
          <DocumentEditor documentId={documentId} />
        </TabsContent>
        <TabsContent value="validation" className="flex-1 min-h-0 overflow-hidden mt-0">
          <ValidationSidebar
            documentId={documentId}
            origin={origin}
            sections={sectionList.map((s) => ({ id: s.id, title: s.title }))}
            editor={editor}
            autoRun={autoRunValidation}
            docType={doc?.doc_type}
          />
        </TabsContent>
        <TabsContent value="ai" className="flex-1 min-h-0 overflow-hidden mt-0">
          <AIAssistPanel editor={editor} documentId={documentId} />
        </TabsContent>
        <TabsContent value="jobs" className="flex-1 min-h-0 overflow-hidden mt-0">
          <div className="flex flex-col h-full [&>aside]:flex [&>aside]:flex-col [&>aside]:h-full [&>aside]:w-full [&>aside]:border-l-0">
            <JobStatusPanel documentId={documentId} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

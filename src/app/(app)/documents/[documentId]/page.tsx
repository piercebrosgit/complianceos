'use client';

import { use } from 'react';
import { DocumentEditor } from '@/components/editor/document-editor';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { JobStatusPanel } from '@/components/jobs/job-status-panel';

export default function DocumentPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = use(params);

  return (
    <div className="flex flex-col h-full -m-4 md:-m-6">
      <EditorToolbar documentId={documentId} />
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <DocumentEditor documentId={documentId} />
        </div>
        <JobStatusPanel documentId={documentId} />
      </div>
    </div>
  );
}

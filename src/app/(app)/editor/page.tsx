'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { DockviewEditorLayout } from '@/components/editor/dockview/dockview-editor-layout';
import { useJobPolling } from '@/lib/hooks/use-job-polling';
import { useEditorStore } from '@/lib/stores/editor-store';
import { api } from '@/lib/utils/api-client';

interface Job {
  id: string;
  status: string;
}

function EditorPageContent() {
  const searchParams = useSearchParams();
  const documentId = searchParams.get('doc') || null;
  const autoRunValidation = searchParams.get('validate') === 'true';
  const reviewEdits = searchParams.get('review_edits') === 'true';

  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  // Push documentId and reviewEdits to store for dockview panels
  useEffect(() => {
    useEditorStore.getState().setDocumentId(documentId);
    useEditorStore.getState().setReviewEdits(reviewEdits);
    return () => {
      useEditorStore.getState().setDocumentId(null);
      useEditorStore.getState().setReviewEdits(false);
    };
  }, [documentId, reviewEdits]);

  // Fetch active job for this document
  useEffect(() => {
    if (!documentId) return;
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

  return (
    <div className="flex flex-col h-[calc(100%+2rem)] md:h-[calc(100%+3rem)] -m-4 md:-m-6">
      <DockviewEditorLayout
        documentId={documentId}
        autoRunValidation={autoRunValidation}
      />
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
      <EditorPageContent />
    </Suspense>
  );
}

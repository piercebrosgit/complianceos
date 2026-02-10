'use client';

import { use, useState, useEffect } from 'react';
import { DocumentEditor } from '@/components/editor/document-editor';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { JobStatusPanel } from '@/components/jobs/job-status-panel';
import { useJobPolling } from '@/lib/hooks/use-job-polling';
import { api } from '@/lib/utils/api-client';

interface Job {
  id: string;
  status: string;
}

export default function DocumentPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = use(params);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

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

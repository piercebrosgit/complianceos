'use client';

import { useState, useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import {
  ShieldCheck,
  Activity,
  Wand2,
} from 'lucide-react';
import { ValidationSidebar } from '@/components/validation/validation-sidebar';
import { JobStatusPanel } from '@/components/jobs/job-status-panel';
import { AIAssistPanel } from '@/components/editor/ai-assist-panel';
import { useGenerationStore } from '@/lib/stores/generation-store';
import type { DocumentOrigin } from '@/types/database';

export type RightPanelTab = 'validation' | 'ai' | 'jobs';

interface SectionInfo {
  id: string;
  title: string;
  depth?: number;
}

interface RightPanelProps {
  documentId: string;
  origin: DocumentOrigin;
  sections: SectionInfo[];
  editor: Editor | null;
  defaultTab?: RightPanelTab;
  autoRunValidation?: boolean;
  docType?: string;
}

export function RightPanel({
  documentId,
  origin,
  sections,
  editor,
  defaultTab = 'validation',
  autoRunValidation = false,
  docType,
}: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<RightPanelTab>(defaultTab);
  const { isGenerating } = useGenerationStore();

  // Auto-switch to Jobs tab when generation starts
  useEffect(() => {
    if (isGenerating) {
      setActiveTab('jobs');
    }
  }, [isGenerating]);

  // Sync default tab when it changes (e.g., ?validate=true opens panel)
  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Tab header */}
      <div className="border-b px-1 flex items-center">
        <TabButton
          active={activeTab === 'validation'}
          onClick={() => setActiveTab('validation')}
          icon={<ShieldCheck className="h-3.5 w-3.5" />}
          label="Validation"
        />
        <TabButton
          active={activeTab === 'ai'}
          onClick={() => setActiveTab('ai')}
          icon={<Wand2 className="h-3.5 w-3.5" />}
          label="AI Assist"
        />
        <TabButton
          active={activeTab === 'jobs'}
          onClick={() => setActiveTab('jobs')}
          icon={<Activity className="h-3.5 w-3.5" />}
          label="Jobs"
          badge={isGenerating ? <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" /> : null}
        />
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden min-h-0">
        {activeTab === 'validation' && (
          <ValidationSidebar
            documentId={documentId}
            origin={origin}
            sections={sections}
            editor={editor}
            autoRun={autoRunValidation}
            docType={docType}
          />
        )}
        {activeTab === 'ai' && (
          <AIAssistPanel editor={editor} documentId={documentId} />
        )}
        {activeTab === 'jobs' && (
          <JobStatusPanelInline documentId={documentId} />
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: React.ReactNode;
}) {
  return (
    <button
      className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors ${
        active
          ? 'border-primary text-foreground'
          : 'border-transparent text-muted-foreground hover:text-foreground'
      }`}
      onClick={onClick}
    >
      {icon}
      {label}
      {badge}
    </button>
  );
}

function JobStatusPanelInline({ documentId }: { documentId: string }) {
  return (
    <div className="flex flex-col h-full [&>aside]:flex [&>aside]:flex-col [&>aside]:h-full [&>aside]:w-full [&>aside]:border-l-0">
      <JobStatusPanel documentId={documentId} />
    </div>
  );
}

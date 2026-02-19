'use client';

import type { IDockviewPanelProps } from 'dockview-react';
import { WidgetWrapper } from './widget-wrapper';
import { OutlineSidebar } from '@/components/editor/outline-sidebar';
import { DocumentEditor } from '@/components/editor/document-editor';
import { ValidationSidebar } from '@/components/validation/validation-sidebar';
import { AIAssistPanel } from '@/components/editor/ai-assist-panel';
import { JobStatusPanel } from '@/components/jobs/job-status-panel';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { PolicyContextWidget } from './policy-context-widget';
import { ComplianceMappingWidget } from './compliance-mapping-widget';
import { ChangeAlertsWidget } from './change-alerts-widget';
import { ReviewCommentsWidget } from './review-comments-widget';
import { ContractClausesWidget } from './contract-clauses-widget';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useDocument } from '@/lib/hooks/use-document';
import type { DocumentOrigin } from '@/types/database';

interface PanelParams {
  documentId: string;
  autoRunValidation?: boolean;
}

// --- Toolbar Panel ---
function EditorToolbarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;
  const editor = useEditorStore((s) => s.editor);
  const { document: doc } = useDocument(documentId);

  return (
    <WidgetWrapper>
      <EditorToolbar documentId={documentId} documentTitle={doc?.title ?? 'Document'} editor={editor} />
    </WidgetWrapper>
  );
}

// --- Outline Panel ---
function OutlineSidebarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;
  const { document: doc, sections } = useDocument(documentId);
  const sectionList = sections.map((s) => ({ id: s.id, title: s.title, depth: s.depth }));

  return (
    <WidgetWrapper>
      <OutlineSidebar sections={sectionList} documentId={documentId} docType={doc?.doc_type} />
    </WidgetWrapper>
  );
}

// --- Document Editor Panel ---
function DocumentEditorPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

  return (
    <WidgetWrapper>
      <div className="h-full overflow-y-auto">
        <DocumentEditor documentId={documentId} />
      </div>
    </WidgetWrapper>
  );
}

// --- Validation Panel ---
function ValidationSidebarPanel({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId, autoRunValidation } = params;
  const editor = useEditorStore((s) => s.editor);
  const { document: doc, sections } = useDocument(documentId);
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

// --- AI Assist Panel ---
function AIAssistPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;
  const editor = useEditorStore((s) => s.editor);

  return (
    <WidgetWrapper>
      <AIAssistPanel editor={editor} documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Job Status Panel ---
function JobStatusPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

  return (
    <WidgetWrapper>
      <div className="flex flex-col h-full [&>aside]:flex [&>aside]:flex-col [&>aside]:h-full [&>aside]:w-full [&>aside]:border-l-0">
        <JobStatusPanel documentId={documentId} />
      </div>
    </WidgetWrapper>
  );
}

// --- Policy Context Panel ---
function PolicyContextPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

  return (
    <WidgetWrapper>
      <PolicyContextWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Compliance Mapping Panel ---
function ComplianceMappingPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

  return (
    <WidgetWrapper>
      <ComplianceMappingWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Change Alerts Panel ---
function ChangeAlertsPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

  return (
    <WidgetWrapper>
      <ChangeAlertsWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Review Comments Panel ---
function ReviewCommentsPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

  return (
    <WidgetWrapper>
      <ReviewCommentsWidget documentId={documentId} />
    </WidgetWrapper>
  );
}

// --- Contract Clauses Panel ---
function ContractClausesPanelWidget({ params }: IDockviewPanelProps<PanelParams>) {
  const { documentId } = params;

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
  aiAssist: AIAssistPanelWidget,
  jobStatus: JobStatusPanelWidget,
  policyContext: PolicyContextPanelWidget,
  complianceMapping: ComplianceMappingPanelWidget,
  changeAlerts: ChangeAlertsPanelWidget,
  reviewComments: ReviewCommentsPanelWidget,
  contractClauses: ContractClausesPanelWidget,
};

'use client';

import { FolderOpen, FileEdit, Sparkles, Link2, GitCompare, Save, Loader2, CheckCircle, Code2, Eye, Columns2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ImportDialog } from '@/components/import/import-dialog';
import { ExportDialog } from '@/components/export/export-dialog';
import type { Editor } from '@tiptap/react';
import type { EditorSlotId } from '@/lib/stores/editor-store';

interface EditorPanelHeaderProps {
  documentTitle: string | null;
  onOpenDocument: () => void;
  slot: EditorSlotId;
  secondaryMode?: 'editor' | 'aiAssist';
  onSecondaryModeChange?: (mode: 'editor' | 'aiAssist') => void;
  syncScrollEnabled?: boolean;
  onSyncScrollToggle?: () => void;
  onCompare?: () => void;
  // New props
  sourceViewMode?: 'rich' | 'source';
  onSourceViewToggle?: () => void;
  companionVisible?: boolean;
  onCompanionToggle?: () => void;
  documentId?: string | null;
  editor?: Editor | null;
  onImportSuccess?: (id: string) => void;
  comparisonActive?: boolean;
  onSave?: () => void;
  saveState?: 'idle' | 'saving' | 'saved';
  onAIAssist?: () => void;
  aiAssistActive?: boolean;
}

export function EditorPanelHeader({
  documentTitle,
  onOpenDocument,
  slot,
  secondaryMode,
  onSecondaryModeChange,
  syncScrollEnabled,
  onSyncScrollToggle,
  onCompare,
  sourceViewMode,
  onSourceViewToggle,
  companionVisible,
  onCompanionToggle,
  documentId,
  editor,
  onImportSuccess,
  comparisonActive,
  onSave,
  saveState = 'idle',
  onAIAssist,
  aiAssistActive,
}: EditorPanelHeaderProps) {
  const isSource = sourceViewMode === 'source';

  return (
    <div className="flex items-center gap-1 px-2 py-1.5 border-b bg-card/80 shrink-0">
      {/* Document title + open button */}
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground px-2"
        title="Open Document"
        onClick={onOpenDocument}
      >
        <FolderOpen className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate max-w-[200px]">
          {documentTitle ?? 'Open Document...'}
        </span>
      </Button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Save button */}
      {onSave && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          title="Save"
          onClick={onSave}
          disabled={!documentId || saveState === 'saving'}
        >
          {saveState === 'saving' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saveState === 'saved' ? (
            <CheckCircle className="h-3.5 w-3.5 text-success" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
        </Button>
      )}

      {/* Source View toggle */}
      {onSourceViewToggle && (
        <Button
          variant="ghost"
          size="icon"
          className={`h-7 w-7 ${isSource ? 'bg-brand/20 text-brand' : ''}`}
          title={isSource ? 'Rich Text View' : 'Source View'}
          onClick={onSourceViewToggle}
          disabled={comparisonActive}
        >
          {isSource ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
        </Button>
      )}

      {/* Import */}
      {onImportSuccess && (
        <ImportDialog compact onImportSuccess={onImportSuccess} />
      )}

      {/* Export */}
      {documentId && editor && (
        <ExportDialog
          compact
          documentId={documentId}
          documentTitle={documentTitle ?? 'Document'}
          editor={editor}
        />
      )}

      {/* Primary only: Companion Pane toggle */}
      {slot === 'primary' && onCompanionToggle && (
        <Button
          variant="ghost"
          size="icon"
          className={`h-7 w-7 ${companionVisible ? 'bg-brand/20 text-brand' : ''}`}
          title="Companion Pane"
          onClick={onCompanionToggle}
        >
          <Columns2 className="h-3.5 w-3.5" />
        </Button>
      )}

      {/* Primary only: AI Assist button — opens companion in AI mode (hidden when companion is open) */}
      {slot === 'primary' && onAIAssist && !companionVisible && (
        <Button
          variant="default"
          size="sm"
          className="h-6 text-xs gap-1 px-2 rounded-sm"
          title="AI Assist"
          onClick={onAIAssist}
        >
          <Sparkles className="h-3 w-3" />
          AI Assist
        </Button>
      )}

      {/* Secondary mode toggle: Editor / AI Assist */}
      {slot === 'secondary' && onSecondaryModeChange && (
        <div className="flex items-center rounded-md border bg-muted/50 p-0.5">
          <Button
            variant={secondaryMode === 'editor' ? 'default' : 'ghost'}
            size="sm"
            className="h-6 text-xs gap-1 px-2 rounded-sm"
            onClick={() => onSecondaryModeChange('editor')}
          >
            <FileEdit className="h-3 w-3" />
            Editor
          </Button>
          <Button
            variant={secondaryMode === 'aiAssist' ? 'default' : 'ghost'}
            size="sm"
            className="h-6 text-xs gap-1 px-2 rounded-sm"
            onClick={() => onSecondaryModeChange('aiAssist')}
          >
            <Sparkles className="h-3 w-3" />
            AI Assist
          </Button>
        </div>
      )}

      {/* Sync scroll toggle — primary pane only, visible in side-by-side */}
      {slot === 'primary' && companionVisible && onSyncScrollToggle && (
        <Button
          variant="ghost"
          size="icon"
          className={`h-7 w-7 ${syncScrollEnabled ? 'bg-brand/20 text-brand' : ''}`}
          title={syncScrollEnabled ? 'Sync Scroll (On)' : 'Sync Scroll (Off)'}
          onClick={onSyncScrollToggle}
        >
          <Link2 className="h-3.5 w-3.5" />
        </Button>
      )}

      {/* Compare toggle — primary pane only, visible in side-by-side */}
      {slot === 'primary' && companionVisible && onCompare && (
        <Button
          variant="ghost"
          size="icon"
          className={`h-7 w-7 ${comparisonActive ? 'bg-brand/20 text-brand' : ''}`}
          title={comparisonActive ? 'Exit Compare' : 'Compare Documents'}
          onClick={onCompare}
        >
          <GitCompare className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}

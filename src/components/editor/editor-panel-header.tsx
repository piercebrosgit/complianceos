'use client';

import { FolderOpen, FileEdit, Sparkles, Link2, GitCompare, Columns2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Editor } from '@tiptap/react';
import type { EditorSlotId } from '@/lib/stores/editor-store';

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  }

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  draft: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400',
  generating: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
};

interface EditorPanelHeaderProps {
  documentTitle: string | null;
  onOpenDocument: () => void;
  slot: EditorSlotId;
  secondaryMode?: 'editor' | 'aiAssist';
  onSecondaryModeChange?: (mode: 'editor' | 'aiAssist') => void;
  syncScrollEnabled?: boolean;
  onSyncScrollToggle?: () => void;
  onCompare?: () => void;
  companionVisible?: boolean;
  onCompanionToggle?: () => void;
  documentId?: string | null;
  editor?: Editor | null;
  comparisonActive?: boolean;
  onClose?: () => void;
  updatedAt?: string | null;
  status?: string | null;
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
  companionVisible,
  onCompanionToggle,
  comparisonActive,
  onClose,
  updatedAt,
  status,
}: EditorPanelHeaderProps) {
  const statusStyle = status ? (STATUS_STYLES[status] || 'bg-muted text-muted-foreground') : '';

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

      {/* Status badge */}
      {status && (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${statusStyle}`}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      )}

      {/* Last updated timestamp */}
      {updatedAt && (
        <div
          className="flex items-center gap-1 text-[10px] text-muted-foreground"
          title={`Last saved: ${new Date(updatedAt).toLocaleString()}`}
        >
          <Clock className="h-3 w-3" />
          <span>Saved {formatTimestamp(updatedAt)}</span>
        </div>
      )}

      {/* Spacer */}
      <div className="flex-1" />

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

      {/* Close button — secondary pane */}
      {slot === 'secondary' && onClose && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          title="Close"
          onClick={onClose}
        >
          <span className="text-sm leading-none">&times;</span>
        </Button>
      )}
    </div>
  );
}

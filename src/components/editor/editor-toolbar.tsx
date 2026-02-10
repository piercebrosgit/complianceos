'use client';

import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Link2,
  ImageIcon,
  Table,
  Undo,
  Redo,
  Download,
  Play,
  Square,
  History,
  Columns2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useGenerationStore } from '@/lib/stores/generation-store';

interface EditorToolbarProps {
  documentId: string;
}

export function EditorToolbar({ documentId }: EditorToolbarProps) {
  const { isEditable, sideBySideMode, toggleSideBySide } = useEditorStore();
  const { isGenerating } = useGenerationStore();

  return (
    <div className="flex items-center gap-1 border-b bg-background px-2 py-1 overflow-x-auto">
      {/* Text formatting */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Bold">
        <Bold className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Italic">
        <Italic className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Underline">
        <Underline className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Strikethrough">
        <Strikethrough className="h-4 w-4" />
      </Button>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Headings */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Heading 1">
        <Heading1 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Heading 2">
        <Heading2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Heading 3">
        <Heading3 className="h-4 w-4" />
      </Button>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Alignment */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Align Left">
        <AlignLeft className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Align Center">
        <AlignCenter className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Align Right">
        <AlignRight className="h-4 w-4" />
      </Button>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Lists */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Bullet List">
        <List className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Numbered List">
        <ListOrdered className="h-4 w-4" />
      </Button>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Insert */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Insert Link">
        <Link2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Insert Image">
        <ImageIcon className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Insert Table">
        <Table className="h-4 w-4" />
      </Button>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Undo/Redo */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Undo">
        <Undo className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Redo">
        <Redo className="h-4 w-4" />
      </Button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right side actions */}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        title="Version History"
      >
        <History className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        title="Side by Side"
        onClick={toggleSideBySide}
      >
        <Columns2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Export">
        <Download className="h-4 w-4" />
      </Button>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {isGenerating ? (
        <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 gap-1">
          <div className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
          Generating
        </Badge>
      ) : (
        <Badge variant="secondary" className="gap-1">
          {isEditable ? 'Editing' : 'Read Only'}
        </Badge>
      )}
    </div>
  );
}

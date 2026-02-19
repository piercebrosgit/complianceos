'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { Editor } from '@tiptap/react';
import { logger } from '@/lib/utils/logger';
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
  ListChecks,
  Heading1,
  Heading2,
  Heading3,
  Link2,
  ImageIcon,
  Table,
  Undo,
  Redo,
  History,
  Columns2,
  ShieldCheck,
  Save,
  Loader2,
  CheckCircle,
  Quote,
  Code2,
  Minus,
  Indent,
  Outdent,
  Superscript,
  Subscript,
  Palette,
  Highlighter,
  ChevronDown,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useGenerationStore } from '@/lib/stores/generation-store';
import { ExportDialog } from '@/components/export/export-dialog';
import { ImportDialog } from '@/components/import/import-dialog';
import { VersionHistoryDialog } from '@/components/editor/version-history-dialog';
import { UrlInputDialog } from '@/components/editor/url-input-dialog';
import { extractSectionContent } from '@/lib/utils/editor-sections';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';

interface EditorToolbarProps {
  documentId: string;
  documentTitle?: string;
  editor: Editor | null;
  onToggleValidation?: () => void;
  showValidation?: boolean;
}

const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48];

const COLOR_PRESETS = [
  '#000000', '#434343', '#666666', '#999999', '#B7B7B7', '#CCCCCC', '#D9D9D9', '#FFFFFF',
  '#E06666', '#F6B26B', '#FFD966', '#93C47D', '#76A5AF', '#6FA8DC', '#8E7CC3', '#C27BA0',
  '#CC0000', '#E69138', '#F1C232', '#6AA84F', '#45818E', '#3D85C6', '#674EA7', '#A64D79',
];

export function EditorToolbar({ documentId, documentTitle = 'Document', editor, onToggleValidation, showValidation }: EditorToolbarProps) {
  const router = useRouter();
  const { isEditable, sideBySideMode, toggleSideBySide, sourceViewMode, setSourceViewMode } = useEditorStore();
  const { isGenerating } = useGenerationStore();
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);

  const handleSave = useCallback(async () => {
    const sections = extractSectionContent();
    if (sections.length === 0) return;

    setSaveState('saving');
    try {
      const { error } = await api.post(`/documents/${documentId}/save`, {
        sections: sections.map((s) => ({
          sectionId: s.sectionId,
          content: s.text,
          contentHtml: s.html,
        })),
        editSource: 'manual',
      });
      if (error) {
        logger.error('Document save failed', { source: 'editor', documentId, error });
        toast.error('Failed to save document', { description: error });
        setSaveState('idle');
        return;
      }
      logger.info('Document saved', { source: 'editor', documentId, sections: sections.length });
      toast.success('Document saved');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2000);
    } catch (err) {
      logger.error('Document save exception', { source: 'editor', documentId, error: err instanceof Error ? err.message : String(err) });
      toast.error('Failed to save document', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
      setSaveState('idle');
    }
  }, [documentId]);

  const isSourceMode = sourceViewMode === 'source';

  function toolbarBtn(
    action: () => void,
    isActive?: boolean,
    disabled?: boolean,
    label?: string
  ) {
    return {
      onClick: () => action(),
      disabled: !editor || disabled || isSourceMode,
      'data-active': isActive || undefined,
      'aria-label': label,
      className: `h-8 w-8 ${isActive ? 'bg-brand/20 text-brand border-brand' : ''}`,
    };
  }

  // Get current font size from editor
  const currentFontSize = editor?.getAttributes('textStyle')?.fontSize || null;

  return (
    <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 h-full overflow-y-auto bg-card">
      {/* Text formatting */}
      <Button
        variant="outline"
        size="icon"
        title="Bold"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleBold().run(),
          editor?.isActive('bold'),
          undefined,
          'Bold'
        )}
      >
        <Bold className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Italic"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleItalic().run(),
          editor?.isActive('italic'),
          undefined,
          'Italic'
        )}
      >
        <Italic className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Underline"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleUnderline().run(),
          editor?.isActive('underline'),
          undefined,
          'Underline'
        )}
      >
        <Underline className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Strikethrough"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleStrike().run(),
          editor?.isActive('strike'),
          undefined,
          'Strikethrough'
        )}
      >
        <Strikethrough className="h-4 w-4" />
      </Button>

{/* Font Size */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2 text-xs gap-1 min-w-[52px]"
            disabled={!editor}
          >
            {currentFontSize ? currentFontSize.replace('px', '') : '16'}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[80px]">
          {FONT_SIZES.map((size) => (
            <DropdownMenuItem
              key={size}
              onClick={() => {
                if (size === 16) {
                  editor?.chain().focus().unsetFontSize().run();
                } else {
                  editor?.chain().focus().setFontSize(`${size}px`).run();
                }
              }}
              className="text-xs"
            >
              {size}px
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

{/* Headings */}
      <Button
        variant="outline"
        size="icon"
        title="Heading 1"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleHeading({ level: 1 }).run(),
          editor?.isActive('heading', { level: 1 }),
          undefined,
          'Heading 1'
        )}
      >
        <Heading1 className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Heading 2"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
          editor?.isActive('heading', { level: 2 }),
          undefined,
          'Heading 2'
        )}
      >
        <Heading2 className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Heading 3"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleHeading({ level: 3 }).run(),
          editor?.isActive('heading', { level: 3 }),
          undefined,
          'Heading 3'
        )}
      >
        <Heading3 className="h-4 w-4" />
      </Button>

{/* Alignment */}
      <Button
        variant="outline"
        size="icon"
        title="Align Left"
        {...toolbarBtn(
          () => editor?.chain().focus().setTextAlign('left').run(),
          editor?.isActive({ textAlign: 'left' }),
          undefined,
          'Align Left'
        )}
      >
        <AlignLeft className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Align Center"
        {...toolbarBtn(
          () => editor?.chain().focus().setTextAlign('center').run(),
          editor?.isActive({ textAlign: 'center' }),
          undefined,
          'Align Center'
        )}
      >
        <AlignCenter className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Align Right"
        {...toolbarBtn(
          () => editor?.chain().focus().setTextAlign('right').run(),
          editor?.isActive({ textAlign: 'right' }),
          undefined,
          'Align Right'
        )}
      >
        <AlignRight className="h-4 w-4" />
      </Button>

{/* Lists */}
      <Button
        variant="outline"
        size="icon"
        title="Bullet List"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleBulletList().run(),
          editor?.isActive('bulletList'),
          undefined,
          'Bullet List'
        )}
      >
        <List className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Numbered List"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleOrderedList().run(),
          editor?.isActive('orderedList'),
          undefined,
          'Numbered List'
        )}
      >
        <ListOrdered className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Task List"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleTaskList().run(),
          editor?.isActive('taskList'),
          undefined,
          'Task List'
        )}
      >
        <ListChecks className="h-4 w-4" />
      </Button>

{/* Blocks */}
      <Button
        variant="outline"
        size="icon"
        title="Blockquote"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleBlockquote().run(),
          editor?.isActive('blockquote'),
          undefined,
          'Blockquote'
        )}
      >
        <Quote className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Code Block"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleCodeBlock().run(),
          editor?.isActive('codeBlock'),
          undefined,
          'Code Block'
        )}
      >
        <Code2 className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Horizontal Rule"
        {...toolbarBtn(
          () => editor?.chain().focus().setHorizontalRule().run(),
          undefined,
          undefined,
          'Horizontal Rule'
        )}
      >
        <Minus className="h-4 w-4" />
      </Button>

{/* Indent / Outdent */}
      <Button
        variant="outline"
        size="icon"
        title="Indent"
        {...toolbarBtn(
          () => editor?.chain().focus().sinkListItem('listItem').run(),
          false,
          !editor?.can().sinkListItem('listItem'),
          'Indent'
        )}
      >
        <Indent className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Outdent"
        {...toolbarBtn(
          () => editor?.chain().focus().liftListItem('listItem').run(),
          false,
          !editor?.can().liftListItem('listItem'),
          'Outdent'
        )}
      >
        <Outdent className="h-4 w-4" />
      </Button>

{/* Text Color */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            title="Text Color"
            disabled={!editor}
          >
            <Palette className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" align="start">
          <p className="text-xs font-medium text-muted-foreground mb-1.5">Text Color</p>
          <div className="grid grid-cols-8 gap-1">
            {COLOR_PRESETS.map((color) => (
              <button
                key={`text-${color}`}
                className="h-5 w-5 rounded border border-border hover:scale-110 transition-transform"
                style={{ backgroundColor: color }}
                onClick={() => editor?.chain().focus().setColor(color).run()}
                title={color}
                aria-label={`Set text color ${color}`}
              />
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-1.5 h-6 text-[10px]"
            onClick={() => editor?.chain().focus().unsetColor().run()}
          >
            Remove color
          </Button>
        </PopoverContent>
      </Popover>

      {/* Highlight Color */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            title="Highlight"
            disabled={!editor}
          >
            <Highlighter className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" align="start">
          <p className="text-xs font-medium text-muted-foreground mb-1.5">Highlight Color</p>
          <div className="grid grid-cols-8 gap-1">
            {COLOR_PRESETS.map((color) => (
              <button
                key={`hl-${color}`}
                className="h-5 w-5 rounded border border-border hover:scale-110 transition-transform"
                style={{ backgroundColor: color }}
                onClick={() => editor?.chain().focus().toggleHighlight({ color }).run()}
                title={color}
                aria-label={`Set highlight color ${color}`}
              />
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-1.5 h-6 text-[10px]"
            onClick={() => editor?.chain().focus().unsetHighlight().run()}
          >
            Remove highlight
          </Button>
        </PopoverContent>
      </Popover>

{/* Superscript / Subscript */}
      <Button
        variant="outline"
        size="icon"
        title="Superscript"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleSuperscript().run(),
          editor?.isActive('superscript'),
          undefined,
          'Superscript'
        )}
      >
        <Superscript className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Subscript"
        {...toolbarBtn(
          () => editor?.chain().focus().toggleSubscript().run(),
          editor?.isActive('subscript'),
          undefined,
          'Subscript'
        )}
      >
        <Subscript className="h-4 w-4" />
      </Button>

{/* Insert */}
      <Button
        variant="outline"
        size="icon"
        title="Insert Link"
        {...toolbarBtn(() => setLinkDialogOpen(true), editor?.isActive('link'), undefined, 'Insert Link')}
      >
        <Link2 className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Insert Image"
        {...toolbarBtn(() => setImageDialogOpen(true), undefined, undefined, 'Insert Image')}
      >
        <ImageIcon className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Insert Table"
        {...toolbarBtn(() => {
          editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        }, undefined, undefined, 'Insert Table')}
      >
        <Table className="h-4 w-4" />
      </Button>

{/* Undo/Redo */}
      <Button
        variant="outline"
        size="icon"
        title="Undo"
        {...toolbarBtn(
          () => editor?.chain().focus().undo().run(),
          false,
          !editor?.can().undo(),
          'Undo'
        )}
      >
        <Undo className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        title="Redo"
        {...toolbarBtn(
          () => editor?.chain().focus().redo().run(),
          false,
          !editor?.can().redo(),
          'Redo'
        )}
      >
        <Redo className="h-4 w-4" />
      </Button>

      {/* Right side actions */}
      <div className="flex flex-wrap items-center gap-1 ml-auto">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          title="Save"
          aria-label="Save"
          onClick={handleSave}
          disabled={saveState === 'saving'}
        >
          {saveState === 'saving' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : saveState === 'saved' ? (
            <CheckCircle className="h-4 w-4 text-success" />
          ) : (
            <Save className="h-4 w-4" />
          )}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          title="Validation"
          aria-label="Validation"
          onClick={onToggleValidation}
          data-active={showValidation || undefined}
        >
          <ShieldCheck className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          title="Version History"
          aria-label="Version History"
          onClick={() => setShowVersionHistory(true)}
        >
          <History className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className={`h-8 w-8 ${isSourceMode ? 'bg-brand/20 text-brand border-brand' : ''}`}
          title={isSourceMode ? 'Rich Text View' : 'Source View'}
          aria-label={isSourceMode ? 'Rich Text View' : 'Source View'}
          onClick={() => setSourceViewMode(isSourceMode ? 'rich' : 'source')}
        >
          {isSourceMode ? <Eye className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className={`h-8 w-8 ${sideBySideMode ? 'bg-brand/20 text-brand border-brand' : ''}`}
          title="Side by Side"
          aria-label="Side by Side"
          onClick={toggleSideBySide}
        >
          <Columns2 className="h-4 w-4" />
        </Button>

        <ImportDialog onImportSuccess={(id) => router.push(`/documents/${id}`)} />
        <ExportDialog documentId={documentId} documentTitle={documentTitle} editor={editor} />

        {isGenerating ? (
          <Badge variant="secondary" className="bg-brand-subtle-bg text-brand-subtle-text gap-1">
            <div className="h-2 w-2 rounded-full bg-brand animate-pulse" />
            Generating
          </Badge>
        ) : (
          <Badge variant="secondary" className="gap-1">
            {isEditable ? 'Editing' : 'Read Only'}
          </Badge>
        )}
      </div>

      <VersionHistoryDialog
        documentId={documentId}
        open={showVersionHistory}
        onOpenChange={setShowVersionHistory}
      />

      <UrlInputDialog
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
        onSubmit={(url) => editor?.chain().focus().setLink({ href: url }).run()}
        title="Insert Link"
        placeholder="https://example.com"
      />
      <UrlInputDialog
        open={imageDialogOpen}
        onOpenChange={setImageDialogOpen}
        onSubmit={(url) => editor?.chain().focus().setImage({ src: url }).run()}
        title="Insert Image"
        placeholder="https://example.com/image.png"
      />
    </div>
  );
}

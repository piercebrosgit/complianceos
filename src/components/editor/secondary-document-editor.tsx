'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Typography from '@tiptap/extension-typography';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { FontSize } from '@/lib/editor/font-size-extension';
import { Markdown } from 'tiptap-markdown';
import { useEffect, useState, useRef } from 'react';
import { useEditorStore } from '@/lib/stores/editor-store';
import { useDocument } from '@/lib/hooks/use-document';

interface SecondaryDocumentEditorProps {
  documentId: string;
}

export function SecondaryDocumentEditor({ documentId }: SecondaryDocumentEditorProps) {
  const isEditable = useEditorStore((s) => s.secondary.isEditable);
  const sourceViewMode = useEditorStore((s) => s.secondary.sourceViewMode);
  const { sections, loading, document: doc } = useDocument(documentId, 'secondary');

  const [sourceText, setSourceText] = useState('');
  const prevViewModeRef = useRef(sourceViewMode);
  const sourceSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Placeholder.configure({
        placeholder: 'Secondary editor...',
      }),
      Typography,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight.configure({ multicolor: true }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-brand underline cursor-pointer' },
      }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      TaskList,
      TaskItem.configure({ nested: true }),
      TextStyle,
      Color,
      Subscript,
      Superscript,
      FontSize,
      Markdown.configure({
        html: true,
        transformPastedText: true,
        transformCopiedText: false,
      }),
    ],
    editable: isEditable,
    content: '<p>Loading document...</p>',
    editorProps: {
      attributes: {
        class:
          'prose prose-sm sm:prose dark:prose-invert max-w-none focus:outline-none min-h-[500px] p-4 md:p-8',
      },
    },
    onFocus: () => {
      useEditorStore.getState().setActiveSlot('secondary');
    },
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to } = ed.state.selection;
      if (from !== to) {
        const text = ed.state.doc.textBetween(from, to);
        useEditorStore.getState().setSlotSelectedText('secondary', text);
      } else {
        useEditorStore.getState().setSlotSelectedText('secondary', '');
      }
    },
  });

  // Push editor to secondary slot
  useEffect(() => {
    if (editor) {
      useEditorStore.getState().setSlotEditor('secondary', editor);
    }
    return () => {
      useEditorStore.getState().setSlotEditor('secondary', null);
    };
  }, [editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(isEditable);
    }
  }, [editor, isEditable]);

  // Load document content from sections
  useEffect(() => {
    if (!editor || loading) return;
    if (sections.length === 0 && doc) {
      editor.commands.setContent(
        '<p>No sections generated yet. Generation may still be in progress.</p>'
      );
      return;
    }
    if (sections.length > 0) {
      const headingLevel = (depth: number) => Math.min(Math.max(depth, 1), 6);
      const sorted = [...sections].sort(
        (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
      );

      const parts = sorted.map((section) => {
        const h = headingLevel(section.depth ?? 1);
        const raw = (section as Record<string, unknown>).section_versions;
        const versionData = (Array.isArray(raw) ? raw[0] : raw) as
          | { content?: string; content_html?: string }
          | null
          | undefined;

        const heading = '#'.repeat(h) + ' ' + section.title;
        const body = versionData?.content || versionData?.content_html || '';
        return heading + '\n\n' + body;
      });

      editor.commands.setContent(parts.join('\n\n'));
    }
  }, [editor, sections, loading, doc]);

  // Sync content when switching between source and rich modes
  useEffect(() => {
    if (!editor) return;
    const prev = prevViewModeRef.current;
    prevViewModeRef.current = sourceViewMode;

    if (prev === 'rich' && sourceViewMode === 'source') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const md = (editor.storage as any).markdown?.getMarkdown?.() as string | undefined;
      setSourceText(md || editor.getHTML());
    } else if (prev === 'source' && sourceViewMode === 'rich') {
      editor.commands.setContent(sourceText);
    }
  }, [editor, sourceViewMode, sourceText]);

  // Listen for AI Assist accept events (source mode replacement)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ text: string }>).detail;
      if (sourceViewMode === 'source' && detail?.text) {
        const { start, end } = sourceSelectionRef.current;
        setSourceText((prev) => prev.slice(0, start) + detail.text + prev.slice(end));
      }
    };
    window.addEventListener('ai-assist-accept', handler);
    return () => window.removeEventListener('ai-assist-accept', handler);
  }, [sourceViewMode]);

  const isSource = sourceViewMode === 'source';

  if (isSource) {
    return (
      <textarea
        className="w-full p-4 md:p-8 font-mono text-sm border-0 outline-none resize-none bg-transparent"
        style={{ minHeight: 'calc(100vh - 6rem)', fieldSizing: 'content' } as React.CSSProperties}
        value={sourceText}
        onChange={(e) => setSourceText(e.target.value)}
        onSelect={(e) => {
          const ta = e.currentTarget;
          sourceSelectionRef.current = { start: ta.selectionStart, end: ta.selectionEnd };
          const selected = sourceText.slice(ta.selectionStart, ta.selectionEnd);
          useEditorStore.getState().setSlotSelectedText('secondary', selected);
        }}
        readOnly={!isEditable}
        spellCheck={false}
      />
    );
  }

  return <EditorContent editor={editor} />;
}

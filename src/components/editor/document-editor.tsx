"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Typography from "@tiptap/extension-typography";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { FontSize } from "@/lib/editor/font-size-extension";
import { Markdown } from "tiptap-markdown";
import { useEffect, useState, useCallback } from "react";
import { InlineAIBar } from "./inline-ai-bar";
import { SlashCommandMenu } from "./slash-commands";
import { SideBySide } from "./side-by-side";
import { useEditorStore } from "@/lib/stores/editor-store";
import { useDocument } from "@/lib/hooks/use-document";

interface DocumentEditorProps {
  documentId: string;
  onEditorReady?: (editor: import('@tiptap/react').Editor) => void;
}

export function DocumentEditor({ documentId, onEditorReady }: DocumentEditorProps) {
  const { isEditable, showAIBar, aiBarPosition, sideBySideMode, toggleSideBySide } = useEditorStore();
  const { showAI } = useEditorStore();
  const { document: doc, sections, loading } = useDocument(documentId);

  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ top: 0, left: 0 });
  const [suggestedHtml, setSuggestedHtml] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Placeholder.configure({
        placeholder: "Start writing or use / for commands...",
      }),
      Typography,
      Underline,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Highlight.configure({ multicolor: true }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: "text-blue-600 underline cursor-pointer" },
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
    content: "<p>Loading document...</p>",
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose dark:prose-invert max-w-none focus:outline-none min-h-[500px] p-4 md:p-8",
      },
    },
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to } = ed.state.selection;
      if (from !== to) {
        const text = ed.state.doc.textBetween(from, to);
        if (text.length > 0) {
          const coords = ed.view.coordsAtPos(from);
          showAI({ top: coords.top - 50, left: coords.left }, text);
        }
      }
    },
    onUpdate: ({ editor: ed }) => {
      // Detect "/" typed at the start of a line for slash commands
      const { from } = ed.state.selection;
      const textBefore = ed.state.doc.textBetween(
        Math.max(0, from - 1),
        from
      );
      if (textBefore === '/') {
        const $pos = ed.state.doc.resolve(from);
        const lineStart = from - $pos.parentOffset;
        const lineText = ed.state.doc.textBetween(lineStart, from);
        if (lineText === '/') {
          const coords = ed.view.coordsAtPos(from);
          setSlashMenuPosition({ top: coords.bottom + 4, left: coords.left });
          setShowSlashMenu(true);
        }
      } else {
        setShowSlashMenu(false);
      }
    },
  });

  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(isEditable);
    }
  }, [editor, isEditable]);

  // Load document content from sections into editor.
  // tiptap-markdown overrides setContent() to auto-parse markdown → HTML,
  // so we pass markdown directly and let the extension handle conversion.
  useEffect(() => {
    if (!editor || loading) return;
    if (sections.length === 0 && doc) {
      editor.commands.setContent(
        "<p>No sections generated yet. Generation may still be in progress.</p>"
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
        // Supabase FK join: single object when FK is on source table, array otherwise
        const raw = (section as Record<string, unknown>).section_versions;
        const versionData = (Array.isArray(raw) ? raw[0] : raw) as
          | { content?: string; content_html?: string }
          | null
          | undefined;

        const heading = "#".repeat(h) + " " + section.title;
        // Prefer raw markdown content; fall back to stored HTML
        const body = versionData?.content || versionData?.content_html || "";
        return heading + "\n\n" + body;
      });

      // Pass combined markdown to setContent — the tiptap-markdown extension
      // intercepts this command and converts it to HTML + ProseMirror nodes.
      editor.commands.setContent(parts.join("\n\n"));
    }
  }, [editor, sections, loading, doc]);

  const handleCloseSideBySide = useCallback(() => {
    toggleSideBySide();
    setSuggestedHtml(null);
  }, [toggleSideBySide]);

  const handleAcceptSuggestion = useCallback(() => {
    if (suggestedHtml && editor) {
      editor.commands.setContent(suggestedHtml);
    }
    handleCloseSideBySide();
  }, [suggestedHtml, editor, handleCloseSideBySide]);

  return (
    <div className="relative">
      {sideBySideMode ? (
        <SideBySide
          originalHtml={editor?.getHTML() ?? ''}
          suggestedHtml={suggestedHtml ?? '<p><em>Make a selection and use the AI bar to generate suggestions.</em></p>'}
          onAccept={handleAcceptSuggestion}
          onReject={handleCloseSideBySide}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      {showAIBar && aiBarPosition && editor && (
        <InlineAIBar
          position={aiBarPosition}
          editor={editor}
          documentId={documentId}
        />
      )}
      {showSlashMenu && editor && (
        <SlashCommandMenu
          editor={editor}
          position={slashMenuPosition}
          onClose={() => setShowSlashMenu(false)}
        />
      )}
    </div>
  );
}

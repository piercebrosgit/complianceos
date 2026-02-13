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
import { useEffect } from "react";
import { InlineAIBar } from "./inline-ai-bar";
import { useEditorStore } from "@/lib/stores/editor-store";
import { useDocument } from "@/lib/hooks/use-document";

interface DocumentEditorProps {
  documentId: string;
}

export function DocumentEditor({ documentId }: DocumentEditorProps) {
  const { isEditable, showAIBar, aiBarPosition } = useEditorStore();
  const { showAI } = useEditorStore();
  const { document: doc, sections, loading } = useDocument(documentId);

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
          // Get coordinates for AI bar positioning
          const coords = ed.view.coordsAtPos(from);
          showAI({ top: coords.top - 50, left: coords.left }, text);
        }
      }
    },
  });

  useEffect(() => {
    if (editor) {
      editor.setEditable(isEditable);
    }
  }, [editor, isEditable]);

  // Load document content from sections into editor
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
      const html = sections
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
        .map((section) => {
          const h = headingLevel(section.depth ?? 1);
          const versions = (section as Record<string, unknown>)
            .section_versions as Array<{ content?: string }> | undefined;
          const content = versions?.[versions.length - 1]?.content || "";
          return `<h${h}>${section.title}</h${h}>${content}`;
        })
        .join("");
      editor.commands.setContent(html);
    }
  }, [editor, sections, loading, doc]);

  return (
    <div className="relative mx-auto max-w-4xl">
      <EditorContent editor={editor} />
      {showAIBar && aiBarPosition && editor && (
        <InlineAIBar
          position={aiBarPosition}
          editor={editor}
          documentId={documentId}
        />
      )}
    </div>
  );
}

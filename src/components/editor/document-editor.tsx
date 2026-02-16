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
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { useEffect, useState, useCallback, useRef } from "react";
import { SlashCommandMenu } from "./slash-commands";
import { SideBySide } from "./side-by-side";
import { useEditorStore } from "@/lib/stores/editor-store";
import { useDocument } from "@/lib/hooks/use-document";

const sectionIdPluginKey = new PluginKey("sectionIds");

interface DocumentEditorProps {
  documentId: string;
  onEditorReady?: (editor: import('@tiptap/react').Editor) => void;
}

export function DocumentEditor({ documentId, onEditorReady }: DocumentEditorProps) {
  const { isEditable, sideBySideMode, toggleSideBySide, sourceViewMode } = useEditorStore();
  const { document: doc, sections, loading } = useDocument(documentId);

  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ top: 0, left: 0 });
  const [suggestedHtml, setSuggestedHtml] = useState<string | null>(null);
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
        useEditorStore.getState().setSelectedText(text);
      } else {
        useEditorStore.getState().setSelectedText('');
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

  // Register a ProseMirror plugin that adds data-section-id attributes to heading
  // DOM elements via node decorations. This survives ProseMirror re-renders because
  // decorations are part of the view layer, not manual DOM mutations.
  const sortedSectionsRef = useRef<typeof sections>([]);
  useEffect(() => {
    if (!editor || sections.length === 0) return;

    const sorted = [...sections].sort(
      (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
    );
    sortedSectionsRef.current = sorted;

    // Build a title→id map for matching headings to sections
    const titleToId = new Map<string, string>();
    for (const s of sorted) {
      const title = s.title.trim();
      if (!titleToId.has(title)) {
        titleToId.set(title, s.id);
      }
    }

    // Remove old plugin instance if present
    try { editor.unregisterPlugin(sectionIdPluginKey); } catch { /* not registered yet */ }

    const plugin = new Plugin({
      key: sectionIdPluginKey,
      props: {
        decorations(state) {
          const decorations: Decoration[] = [];
          state.doc.descendants((node, pos) => {
            if (node.type.name === 'heading') {
              const title = node.textContent.trim();
              const sectionId = titleToId.get(title);
              if (sectionId) {
                decorations.push(
                  Decoration.node(pos, pos + node.nodeSize, {
                    'data-section-id': sectionId,
                  })
                );
              }
            }
          });
          return DecorationSet.create(state.doc, decorations);
        },
      },
    });

    editor.registerPlugin(plugin);

    return () => {
      try { editor.unregisterPlugin(sectionIdPluginKey); } catch { /* editor may be destroyed */ }
    };
  }, [editor, sections]);

  // Sync content when switching between source and rich modes
  useEffect(() => {
    if (!editor) return;
    const prev = prevViewModeRef.current;
    prevViewModeRef.current = sourceViewMode;

    if (prev === 'rich' && sourceViewMode === 'source') {
      // Switching to source: extract markdown from editor
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const md = (editor.storage as any).markdown?.getMarkdown?.() as string | undefined;
      setSourceText(md || editor.getHTML());
    } else if (prev === 'source' && sourceViewMode === 'rich') {
      // Switching back to rich: push source text back into editor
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

  const isSource = sourceViewMode === 'source';

  return (
    <div className="relative">
      {sideBySideMode ? (
        <SideBySide
          originalHtml={editor?.getHTML() ?? ''}
          suggestedHtml={suggestedHtml ?? '<p><em>Make a selection and use the AI bar to generate suggestions.</em></p>'}
          onAccept={handleAcceptSuggestion}
          onReject={handleCloseSideBySide}
          sourceText={isSource ? sourceText : undefined}
          onSourceChange={isSource ? setSourceText : undefined}
          sourceReadOnly={!isEditable}
        />
      ) : isSource ? (
        <textarea
          className="w-full p-4 md:p-8 font-mono text-sm border-0 outline-none resize-none bg-transparent"
          style={{ minHeight: 'calc(100vh - 6rem)', fieldSizing: 'content' } as React.CSSProperties}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          onSelect={(e) => {
            const ta = e.currentTarget;
            sourceSelectionRef.current = { start: ta.selectionStart, end: ta.selectionEnd };
            const selected = sourceText.slice(ta.selectionStart, ta.selectionEnd);
            useEditorStore.getState().setSelectedText(selected);
          }}
          readOnly={!isEditable}
          spellCheck={false}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      {!isSource && showSlashMenu && editor && (
        <SlashCommandMenu
          editor={editor}
          position={slashMenuPosition}
          onClose={() => setShowSlashMenu(false)}
        />
      )}
    </div>
  );
}

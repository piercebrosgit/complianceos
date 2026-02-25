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
const highlightPluginKey = new PluginKey("sectionHighlight");
const pendingDiffPluginKey = new PluginKey("pendingDiffs");

interface DocumentEditorProps {
  documentId: string | null;
  onEditorReady?: (editor: import('@tiptap/react').Editor) => void;
}

export function DocumentEditor({ documentId, onEditorReady }: DocumentEditorProps) {
  const { isEditable, sideBySideMode, toggleSideBySide, sourceViewMode } = useEditorStore();
  const { document: doc, sections, loading, refresh } = useDocument(documentId);
  const [generationPending, setGenerationPending] = useState(false);

  // Watch for refresh signal from other components (e.g., after applying edits)
  const refreshSignal = useEditorStore((s) => s.refreshSignal);
  useEffect(() => {
    if (refreshSignal > 0 && documentId) {
      console.log('[DocumentEditor] Refresh signal received, refreshing document...');
      refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSignal]);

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
        HTMLAttributes: { class: "text-brand underline cursor-pointer" },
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
    onFocus: () => {
      useEditorStore.getState().setActiveSlot('primary');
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
    if (editor) {
      useEditorStore.getState().setEditor(editor);
      if (onEditorReady) onEditorReady(editor);
    }
    return () => {
      useEditorStore.getState().setEditor(null);
    };
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(isEditable);
    }
  }, [editor, isEditable]);

  // Poll for sections when a document exists but has no content yet (generation in progress)
  useEffect(() => {
    if (sections.length > 0 || !doc || loading) {
      setGenerationPending(false);
      return;
    }
    setGenerationPending(true);
    const interval = setInterval(() => { refresh(); }, 5000);
    return () => clearInterval(interval);
  }, [sections.length, doc, loading, refresh]);

  // Diff view state — declared before content-loading effect so the guard can reference it
  const pendingEditDiffs = useEditorStore((s) => s.pendingEditDiffs);
  const wasDiffViewRef = useRef(false);
  const pendingDiffTitlesRef = useRef<Set<string>>(new Set());
  const [diffModeActive, setDiffModeActive] = useState(false);
  const [diffSectionCount, setDiffSectionCount] = useState(0);

  // Load document content from sections into editor.
  // tiptap-markdown overrides setContent() to auto-parse markdown → HTML,
  // so we pass markdown directly and let the extension handle conversion.
  useEffect(() => {
    if (!editor || loading) return;
    // Skip content loading when diff view is active — the diff effect manages content
    if (wasDiffViewRef.current) return;
    if (sections.length === 0 && doc) {
      editor.commands.setContent("");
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

  // Watch for pending edit diffs — show proposed content and highlight changed sections

  useEffect(() => {
    console.log('[DocumentEditor] diff useEffect fired:', {
      hasEditor: !!editor,
      loading,
      pendingEditDiffs: pendingEditDiffs?.length ?? null,
      sections: sections.length,
      wasDiffView: wasDiffViewRef.current,
    });
    if (!editor || loading) return;

    if (pendingEditDiffs && pendingEditDiffs.length > 0 && sections.length > 0) {
      console.log('[DocumentEditor] Rendering pending edit diffs:', pendingEditDiffs.length, 'diffs for', sections.length, 'sections');

      // Build a lookup of sectionId → diff data
      const diffMap = new Map(
        pendingEditDiffs.map((d) => [d.sectionId, d])
      );

      // Track which section titles have diffs for decoration highlighting
      const diffTitles = new Set<string>();

      const headingLevel = (depth: number) => Math.min(Math.max(depth, 1), 6);
      const sorted = [...sections].sort(
        (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
      );

      const parts = sorted.map((section) => {
        const h = headingLevel(section.depth ?? 1);
        const heading = "#".repeat(h) + " " + section.title;

        const diff = diffMap.get(section.id);
        if (diff) {
          // Show the PROPOSED content for this section (replaces current content)
          diffTitles.add(section.title.trim());
          console.log('[DocumentEditor] Section with diff:', section.title, '| proposed length:', diff.pendingContent.length);
          return heading + "\n\n" + diff.pendingContent;
        }

        // No pending edit — render active content normally
        const raw = (section as Record<string, unknown>).section_versions;
        const versionData = (Array.isArray(raw) ? raw[0] : raw) as
          | { content?: string; content_html?: string }
          | null
          | undefined;
        const body = versionData?.content || versionData?.content_html || "";
        return heading + "\n\n" + body;
      });

      pendingDiffTitlesRef.current = diffTitles;
      editor.commands.setContent(parts.join("\n\n"));
      editor.setEditable(false);
      wasDiffViewRef.current = true;
      setDiffModeActive(true);
      setDiffSectionCount(diffTitles.size);

      // Trigger decoration update for green highlighting
      const tr = editor.state.tr.setMeta('pending-diff-update', true);
      editor.view.dispatch(tr);

      console.log('[DocumentEditor] Diff view active — editor set to read-only, highlighted sections:', [...diffTitles]);
    } else if (wasDiffViewRef.current && !pendingEditDiffs) {
      // Diffs cleared — refresh clean content from DB and restore editable
      console.log('[DocumentEditor] Diffs cleared — refreshing document');
      wasDiffViewRef.current = false;
      pendingDiffTitlesRef.current = new Set();
      setDiffModeActive(false);
      setDiffSectionCount(0);
      refresh();
      editor.setEditable(isEditable);

      // Clear decorations
      const tr = editor.state.tr.setMeta('pending-diff-update', true);
      editor.view.dispatch(tr);
    }
  }, [editor, pendingEditDiffs, sections, loading, refresh, isEditable]);

  // ProseMirror plugin to highlight changed section headings with a green left border
  useEffect(() => {
    if (!editor) return;

    try { editor.unregisterPlugin(pendingDiffPluginKey); } catch { /* not registered yet */ }

    const plugin = new Plugin({
      key: pendingDiffPluginKey,
      state: {
        init() { return DecorationSet.empty; },
        apply(tr, oldSet) {
          if (!tr.getMeta('pending-diff-update')) {
            return tr.docChanged ? oldSet.map(tr.mapping, tr.doc) : oldSet;
          }

          const titles = pendingDiffTitlesRef.current;
          if (!titles || titles.size === 0) return DecorationSet.empty;

          const decorations: Decoration[] = [];
          tr.doc.descendants((node, pos) => {
            if (node.type.name === 'heading') {
              const title = node.textContent.trim();
              if (titles.has(title)) {
                decorations.push(
                  Decoration.node(pos, pos + node.nodeSize, {
                    class: 'pending-diff-heading',
                  })
                );
              }
            }
          });

          return DecorationSet.create(tr.doc, decorations);
        },
      },
      props: {
        decorations(state) {
          return pendingDiffPluginKey.getState(state) as DecorationSet;
        },
      },
    });

    editor.registerPlugin(plugin);
    return () => {
      try { editor.unregisterPlugin(pendingDiffPluginKey); } catch { /* editor may be destroyed */ }
    };
  }, [editor]);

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

  // Register a ProseMirror plugin for section highlighting via decorations.
  // Reads highlightTarget from the store and decorates the matching node.
  // Clears on any user-initiated edit (docChanged transaction).
  useEffect(() => {
    if (!editor) return;

    try { editor.unregisterPlugin(highlightPluginKey); } catch { /* not registered yet */ }

    // Multi-strategy text matching for finding issue text within a node
    function matchesSearch(nodeText: string, search: string): boolean {
      if (nodeText.includes(search.slice(0, 80))) return true;
      const markerMatch = search.match(/^(\w+)\s+marker/i);
      if (markerMatch && nodeText.includes(markerMatch[1])) return true;
      const colonIdx = search.indexOf(': ');
      if (colonIdx > 0 && nodeText.includes(search.slice(colonIdx + 2, colonIdx + 42))) return true;
      const quoted = search.match(/['"]([^'"]{10,})['"]/);
      if (quoted && nodeText.includes(quoted[1].slice(0, 40))) return true;
      return false;
    }

    const plugin = new Plugin({
      key: highlightPluginKey,
      state: {
        init() { return DecorationSet.empty; },
        apply(tr, oldSet) {
          // Clear highlight when the user edits the document
          if (tr.docChanged && !tr.getMeta('highlight-update')) {
            useEditorStore.getState().setHighlightTarget(null);
            return DecorationSet.empty;
          }

          // Only recalculate when explicitly triggered
          if (!tr.getMeta('highlight-update')) {
            return tr.docChanged ? oldSet.map(tr.mapping, tr.doc) : oldSet;
          }

          const target = useEditorStore.getState().highlightTarget;
          if (!target) return DecorationSet.empty;

          const { sectionId, searchText } = target;
          const decorations: Decoration[] = [];
          let foundSection = false;

          // Find the heading node for this section
          tr.doc.descendants((node, pos) => {
            if (node.type.name === 'heading') {
              const title = node.textContent.trim();
              const matchedId = sortedSectionsRef.current.find(
                (s) => s.title.trim() === title
              )?.id;

              if (matchedId === sectionId) {
                foundSection = true;

                if (!searchText) {
                  // No search text — highlight the heading itself
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      class: 'section-highlight',
                    })
                  );
                  return false; // stop traversal
                }

                // Search text provided — find matching content node within this section
                // Walk sibling nodes after the heading until the next same-or-higher heading
                const headingLevel = node.attrs.level as number;
                let searchPos = pos + node.nodeSize;
                let matched = false;

                while (searchPos < tr.doc.content.size) {
                  const childNode = tr.doc.nodeAt(searchPos);
                  if (!childNode) break;

                  // Stop at next heading of same or higher level
                  if (childNode.type.name === 'heading') {
                    const nextLevel = childNode.attrs.level as number;
                    if (nextLevel <= headingLevel) break;
                  }

                  // Check if this node's text matches
                  const nodeText = childNode.textContent;
                  if (nodeText && matchesSearch(nodeText, searchText)) {
                    decorations.push(
                      Decoration.node(searchPos, searchPos + childNode.nodeSize, {
                        class: 'section-highlight',
                      })
                    );
                    matched = true;
                    break;
                  }

                  searchPos += childNode.nodeSize;
                }

                // Fallback to heading if no content node matched
                if (!matched) {
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      class: 'section-highlight',
                    })
                  );
                }

                return false; // stop traversal
              }
            }

            // Don't descend into headings we already processed
            return !foundSection;
          });

          return DecorationSet.create(tr.doc, decorations);
        },
      },
      props: {
        decorations(state) {
          return highlightPluginKey.getState(state) as DecorationSet;
        },
      },
    });

    editor.registerPlugin(plugin);

    return () => {
      try { editor.unregisterPlugin(highlightPluginKey); } catch { /* editor may be destroyed */ }
    };
  }, [editor]);

  // Watch the store for highlight changes and dispatch a transaction to trigger decorations
  useEffect(() => {
    if (!editor) return;

    const unsub = useEditorStore.subscribe((state, prev) => {
      if (state.highlightTarget !== prev.highlightTarget) {
        const tr = editor.state.tr.setMeta('highlight-update', true);
        editor.view.dispatch(tr);
      }
    });

    return () => { unsub(); };
  }, [editor]);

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
      {diffModeActive && (
        <div className="mx-4 md:mx-8 mt-4 rounded-lg border border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-950/40 p-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm font-medium text-green-700 dark:text-green-300">
              Review Mode — {diffSectionCount} section{diffSectionCount !== 1 ? 's' : ''} modified
            </span>
            <span className="text-xs text-green-600 dark:text-green-400 ml-auto">
              Sections with changes are highlighted with a green border. Accept or reject edits in the Edit Review panel.
            </span>
          </div>
        </div>
      )}
      {generationPending && (
        <div className="mx-4 md:mx-8 mt-4 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/40 p-4">
          <div className="flex items-center gap-3 mb-3">
            <svg className="h-5 w-5 text-blue-500 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
              Generating policy content &mdash; this usually takes about a minute...
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200 dark:bg-blue-800">
            <div className="h-full w-1/3 rounded-full bg-blue-500 animate-[pulse-bar_2s_ease-in-out_infinite]" />
          </div>
          <style jsx>{`
            @keyframes pulse-bar {
              0%, 100% { transform: translateX(-100%); }
              50% { transform: translateX(300%); }
            }
          `}</style>
        </div>
      )}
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

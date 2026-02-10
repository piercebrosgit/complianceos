'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Table,
  Image,
  Minus,
  type LucideIcon,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';

interface SlashCommand {
  title: string;
  description: string;
  icon: LucideIcon;
  action: (editor: Editor) => void;
}

const commands: SlashCommand[] = [
  {
    title: 'Heading 1',
    description: 'Large section heading',
    icon: Heading1,
    action: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    title: 'Heading 2',
    description: 'Medium section heading',
    icon: Heading2,
    action: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    title: 'Heading 3',
    description: 'Small section heading',
    icon: Heading3,
    action: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    title: 'Bullet List',
    description: 'Create an unordered list',
    icon: List,
    action: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    title: 'Numbered List',
    description: 'Create an ordered list',
    icon: ListOrdered,
    action: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    title: 'Task List',
    description: 'Create a checklist',
    icon: CheckSquare,
    action: (editor) => editor.chain().focus().toggleTaskList().run(),
  },
  {
    title: 'Quote',
    description: 'Add a blockquote',
    icon: Quote,
    action: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    title: 'Code Block',
    description: 'Add a code block',
    icon: Code,
    action: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    title: 'Table',
    description: 'Insert a table',
    icon: Table,
    action: (editor) =>
      editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    title: 'Image',
    description: 'Insert an image from URL',
    icon: Image,
    action: (editor) => {
      const url = window.prompt('Enter image URL:');
      if (url) editor.chain().focus().setImage({ src: url }).run();
    },
  },
  {
    title: 'Divider',
    description: 'Insert a horizontal line',
    icon: Minus,
    action: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
];

interface SlashCommandMenuProps {
  editor: Editor;
  position: { top: number; left: number };
  onClose: () => void;
}

export function SlashCommandMenu({ editor, position, onClose }: SlashCommandMenuProps) {
  const [filter, setFilter] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const filtered = commands.filter(
    (cmd) =>
      cmd.title.toLowerCase().includes(filter.toLowerCase()) ||
      cmd.description.toLowerCase().includes(filter.toLowerCase())
  );

  const handleSelect = useCallback(
    (index: number) => {
      const cmd = filtered[index];
      if (cmd) {
        // Delete the "/" trigger character
        editor.chain().focus().deleteRange({
          from: editor.state.selection.from - filter.length - 1,
          to: editor.state.selection.from,
        }).run();
        cmd.action(editor);
        onClose();
      }
    },
    [editor, filtered, filter, onClose]
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSelect(selectedIndex);
      } else if (e.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, filtered.length, handleSelect, onClose]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filter]);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 w-72 rounded-lg border bg-popover shadow-lg"
      style={{ top: position.top, left: position.left }}
    >
      <div className="p-2">
        <input
          type="text"
          placeholder="Filter commands..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full bg-transparent px-2 py-1 text-sm outline-none"
          autoFocus
        />
      </div>
      <div className="max-h-64 overflow-y-auto border-t">
        {filtered.map((cmd, i) => (
          <button
            key={cmd.title}
            onClick={() => handleSelect(i)}
            className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors ${
              i === selectedIndex ? 'bg-accent' : 'hover:bg-accent/50'
            }`}
          >
            <cmd.icon className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="font-medium">{cmd.title}</p>
              <p className="text-xs text-muted-foreground">{cmd.description}</p>
            </div>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="px-3 py-4 text-center text-sm text-muted-foreground">
            No commands found
          </p>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Editor } from '@tiptap/react';
import {
  Wand2,
  Expand,
  Shrink,
  SpellCheck,
  Mic,
  X,
  Loader2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useEditorStore } from '@/lib/stores/editor-store';

interface InlineAIBarProps {
  position: { top: number; left: number };
  editor: Editor;
  documentId: string;
}

export function InlineAIBar({ position, editor, documentId }: InlineAIBarProps) {
  const { selectedText, hideAI } = useEditorStore();
  const [customInstruction, setCustomInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  async function handleAction(
    action: 'rewrite' | 'expand' | 'shorten' | 'fix_grammar' | 'change_tone' | 'custom'
  ) {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/ai/inline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          selectedText,
          documentId,
          customInstruction: action === 'custom' ? customInstruction : undefined,
        }),
      });
      const result = await response.json();
      if (result.data?.suggested) {
        setSuggestion(result.data.suggested);
      } else {
        setSuggestion(`Error: ${result.error || 'Failed to get suggestion'}`);
      }
    } catch {
      setSuggestion('Error: Failed to connect to AI service');
    } finally {
      setLoading(false);
    }
  }

  function handleAccept() {
    if (suggestion && editor) {
      const { from, to } = editor.state.selection;
      editor.chain().focus().deleteRange({ from, to }).insertContent(suggestion).run();
    }
    hideAI();
    setSuggestion(null);
  }

  function handleReject() {
    setSuggestion(null);
    hideAI();
  }

  return (
    <div
      className="fixed z-50 flex flex-col gap-2 rounded-lg border bg-popover p-2 shadow-lg"
      style={{ top: position.top, left: position.left }}
    >
      {loading ? (
        <div className="flex items-center gap-2 px-2 py-1">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Thinking...</span>
        </div>
      ) : suggestion ? (
        <div className="space-y-2">
          <p className="text-sm max-w-[300px] max-h-[100px] overflow-y-auto">
            {suggestion}
          </p>
          <div className="flex gap-1">
            <Button size="sm" onClick={handleAccept} className="h-7">
              <Check className="h-3 w-3 mr-1" />
              Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleReject}
              className="h-7"
            >
              <X className="h-3 w-3 mr-1" />
              Reject
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleAction('rewrite')}
              className="h-7 text-xs"
            >
              <Wand2 className="h-3 w-3 mr-1" />
              Rewrite
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleAction('expand')}
              className="h-7 text-xs"
            >
              <Expand className="h-3 w-3 mr-1" />
              Expand
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleAction('shorten')}
              className="h-7 text-xs"
            >
              <Shrink className="h-3 w-3 mr-1" />
              Shorten
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleAction('fix_grammar')}
              className="h-7 text-xs"
            >
              <SpellCheck className="h-3 w-3 mr-1" />
              Fix
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={hideAI}
              className="h-7 w-7"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          <div className="flex gap-1">
            <Input
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              placeholder="Custom instruction..."
              className="h-7 text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customInstruction.trim()) {
                  handleAction('custom');
                }
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

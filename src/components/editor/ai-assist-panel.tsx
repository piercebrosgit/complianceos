'use client';

import { useState, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Wand2,
  Expand,
  Shrink,
  SpellCheck,
  Check as CheckIcon,
  X,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useEditorStore } from '@/lib/stores/editor-store';

interface AIAssistPanelProps {
  editor: Editor | null;
  documentId: string;
}

export function AIAssistPanel({ editor }: AIAssistPanelProps) {
  const [customInstruction, setCustomInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const selectedText = useEditorStore((s) => s.selectedText);
  const sourceViewMode = useEditorStore((s) => s.sourceViewMode);

  const handleAction = useCallback(
    async (action: 'rewrite' | 'expand' | 'shorten' | 'fix_grammar' | 'custom') => {
      if (!selectedText) return;
      setLoading(true);
      try {
        const res = await fetch('/api/v1/ai/inline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            selectedText,
            customInstruction: action === 'custom' ? customInstruction : undefined,
          }),
        });
        const json = await res.json();
        if (json.data?.suggested) {
          setSuggestion(json.data.suggested);
        }
      } catch {
        setSuggestion('Error: Failed to connect to AI service');
      } finally {
        setLoading(false);
      }
    },
    [selectedText, customInstruction]
  );

  const handleAccept = useCallback(() => {
    if (!suggestion) return;
    if (sourceViewMode === 'source') {
      window.dispatchEvent(new CustomEvent('ai-assist-accept', { detail: { text: suggestion } }));
    } else if (editor) {
      const { from, to } = editor.state.selection;
      editor.chain().focus().deleteRange({ from, to }).insertContent(suggestion).run();
    }
    setSuggestion(null);
    setCustomInstruction('');
  }, [suggestion, editor, sourceViewMode]);

  const handleReject = useCallback(() => {
    setSuggestion(null);
  }, []);

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Wand2 className="h-3 w-3" />
              AI Assist
            </div>

            <div className="rounded-md border p-3 space-y-3">
              {!selectedText ? (
                <div className="text-center py-6">
                  <Wand2 className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm font-medium">Select text to get started</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Highlight text in the editor, then choose an action below.
                  </p>
                </div>
              ) : loading ? (
                <div className="flex items-center gap-2 py-4 justify-center">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Thinking...</span>
                </div>
              ) : suggestion ? (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground">Suggestion</p>
                  <div className="text-sm overflow-y-auto whitespace-pre-wrap border rounded p-2 bg-muted/30 dark:bg-black max-h-[300px]">
                    {suggestion}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={handleAccept}>
                      <CheckIcon className="h-3.5 w-3.5 mr-1" />
                      Accept
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={handleReject}>
                      <X className="h-3.5 w-3.5 mr-1" />
                      Reject
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Selected text</p>
                    <p className="text-sm text-foreground border rounded p-2 bg-muted/30 dark:bg-black line-clamp-3" title={selectedText}>
                      &ldquo;{selectedText.length > 150 ? selectedText.slice(0, 150) + '...' : selectedText}&rdquo;
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Actions</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => handleAction('rewrite')}>
                        <Wand2 className="h-3.5 w-3.5 mr-1" />
                        Rewrite
                      </Button>
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => handleAction('expand')}>
                        <Expand className="h-3.5 w-3.5 mr-1" />
                        Expand
                      </Button>
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => handleAction('shorten')}>
                        <Shrink className="h-3.5 w-3.5 mr-1" />
                        Shorten
                      </Button>
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => handleAction('fix_grammar')}>
                        <SpellCheck className="h-3.5 w-3.5 mr-1" />
                        Fix Grammar
                      </Button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">Custom instruction</p>
                    <div className="flex gap-1.5">
                      <Input
                        value={customInstruction}
                        onChange={(e) => setCustomInstruction(e.target.value)}
                        placeholder="e.g. Make it more formal..."
                        className="h-8 text-xs dark:bg-black"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && customInstruction.trim()) {
                            handleAction('custom');
                          }
                        }}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs shrink-0"
                        disabled={!customInstruction.trim()}
                        onClick={() => handleAction('custom')}
                      >
                        Go
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

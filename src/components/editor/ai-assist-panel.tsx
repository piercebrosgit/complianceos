'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Wand2,
  Expand,
  Shrink,
  SpellCheck,
  Check as CheckIcon,
  X,
  Loader2,
  Send,
  MessageSquare,
  Sparkles,
  FileEdit,
  FilePlus,
  Play,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useEditorStore } from '@/lib/stores/editor-store';

interface AIAssistPanelProps {
  editor: Editor | null;
  documentId: string;
}

interface SectionEdit {
  section_id: string | null;
  section_title: string;
  edit_type: 'add_section' | 'modify_section';
  original_content: string | null;
  proposed_content: string;
  rationale: string;
  requirements_addressed: string[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  /** The original user direction that produced this assistant response */
  direction?: string;
}

export function AIAssistPanel({ editor, documentId }: AIAssistPanelProps) {
  const [customInstruction, setCustomInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const selectedText = useEditorStore((s) => s.selectedText);
  const sourceViewMode = useEditorStore((s) => s.sourceViewMode);

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  // Edit application state
  const [editLoading, setEditLoading] = useState(false);
  const [pendingEdits, setPendingEdits] = useState<SectionEdit[] | null>(null);
  const [editDirection, setEditDirection] = useState<string | null>(null);
  const [applyingEdits, setApplyingEdits] = useState(false);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Get the primary editor for document context
  const primaryEditor = useEditorStore((s) => s.primary.editor);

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

  // Chat handler — sends direction without requiring text selection
  const handleChat = useCallback(async () => {
    const message = chatInput.trim();
    if (!message) return;

    // Get document content for context
    const activeEditor = primaryEditor || editor;
    const docContent = activeEditor
      ? activeEditor.state.doc.textBetween(0, Math.min(activeEditor.state.doc.content.size, 8000))
      : '';

    setChatInput('');
    setChatMessages((prev) => [...prev, { role: 'user', content: message }]);
    setChatLoading(true);

    try {
      const res = await fetch('/api/v1/ai/inline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          message,
          documentContext: docContent || undefined,
          documentId,
        }),
      });
      const json = await res.json();
      const reply = json.data?.suggested || json.error || 'No response from AI';
      setChatMessages((prev) => [...prev, { role: 'assistant', content: reply, direction: message }]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Error: Failed to connect to AI service' },
      ]);
    } finally {
      setChatLoading(false);
    }
  }, [chatInput, primaryEditor, editor, documentId]);

  // Generate edits from a chat direction
  const handleGenerateEdits = useCallback(async (direction: string) => {
    console.log('[AIAssist] handleGenerateEdits called:', direction.slice(0, 80));
    toast.info('Generating edits...');
    setEditLoading(true);
    setPendingEdits(null);
    setEditDirection(direction);
    try {
      const res = await fetch('/api/v1/ai/chat-edits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, direction }),
      });

      let json: any;
      try {
        json = await res.json();
      } catch {
        toast.error(`Server returned invalid response (${res.status})`);
        setEditDirection(null);
        return;
      }

      if (!res.ok) {
        toast.error(json.error || `Failed to generate edits (${res.status})`);
        setEditDirection(null);
        return;
      }

      const edits = json.data?.edits;
      console.log('[AIAssist] chat-edits response:', { editCount: edits?.length, edits: edits?.map((e: any) => ({ title: e.section_title, type: e.edit_type })) });
      if (!edits || !Array.isArray(edits) || edits.length === 0) {
        toast.error('AI did not return any edits. Try rephrasing your request.');
        setEditDirection(null);
        return;
      }

      setPendingEdits(edits);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to connect to AI service');
      setEditDirection(null);
    } finally {
      setEditLoading(false);
    }
  }, [documentId]);

  // Apply pending edits to document
  const handleApplyEdits = useCallback(async () => {
    console.log('[AIAssist] handleApplyEdits called, pendingEdits:', pendingEdits?.length, 'documentId:', documentId);
    if (!pendingEdits || pendingEdits.length === 0) {
      console.warn('[AIAssist] No pending edits to apply!');
      toast.error('No edits to apply');
      return;
    }
    if (!documentId) {
      console.error('[AIAssist] No documentId!');
      toast.error('No document loaded');
      return;
    }
    toast.info(`Applying ${pendingEdits.length} edit${pendingEdits.length !== 1 ? 's' : ''} to document...`);
    setApplyingEdits(true);
    try {
      const res = await fetch('/api/v1/compliance/gaps/apply-edits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId,
          edits: pendingEdits,
          source: 'chat_edit',
        }),
      });

      let json: any;
      try {
        json = await res.json();
      } catch {
        console.error('[AIAssist] apply-edits returned non-JSON response, status:', res.status);
        toast.error(`Server returned invalid response (${res.status})`);
        return;
      }

      if (!res.ok) {
        console.error('[AIAssist] apply-edits failed:', json.error, 'status:', res.status);
        toast.error(json.error || `Failed to apply edits (${res.status})`);
        return;
      }

      const appliedCount = json.data?.applied_count || 0;
      const appliedSectionIds = json.data?.section_ids || [];
      console.log('[AIAssist] apply-edits succeeded:', { appliedCount, appliedSectionIds });

      if (appliedCount === 0) {
        toast.warning('No edits could be applied. The AI may have returned edits without valid section IDs.');
        setPendingEdits(null);
        setEditDirection(null);
        return;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Applied ${appliedCount} edit${appliedCount !== 1 ? 's' : ''} to the document. Review changes in the Edit Review panel.`,
        },
      ]);

      // Trigger a document refresh so the editor picks up new sections (add_section edits)
      console.log('[AIAssist] Triggering document refresh...');
      useEditorStore.getState().triggerRefresh();

      // Small delay to allow refresh to start, then fetch pending edits
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Fetch pending edits and push diff data into the editor store
      // so the document editor can show proposed content with highlighting
      try {
        console.log('[AIAssist] Fetching pending-edits for diff display...');
        const pendingRes = await fetch(`/api/v1/documents/${documentId}/pending-edits`);
        console.log('[AIAssist] pending-edits response status:', pendingRes.status);
        if (pendingRes.ok) {
          const pendingJson = await pendingRes.json();
          const pendingEditsData = pendingJson.data?.edits || [];
          console.log('[AIAssist] pending edits data:', pendingEditsData.length, 'edits:', pendingEditsData.map((e: any) => ({ id: e.section_id, title: e.section_title })));
          if (pendingEditsData.length > 0) {
            const diffs = pendingEditsData.map((e: { section_id: string; active_content: string | null; pending_content: string }) => ({
              sectionId: e.section_id,
              activeContent: e.active_content || '',
              pendingContent: e.pending_content,
            }));
            console.log('[AIAssist] Setting pendingEditDiffs in store:', diffs.length, 'diffs');
            useEditorStore.getState().setPendingEditDiffs(diffs);
            toast.success(`${appliedCount} edit${appliedCount !== 1 ? 's' : ''} applied — review changes in the document`);
          } else {
            console.warn('[AIAssist] pending-edits returned 0 edits despite apply succeeding!');
            toast.warning('Edits were saved but could not be loaded for review. Try refreshing the page.');
          }
        } else {
          console.error('[AIAssist] pending-edits fetch failed:', pendingRes.status);
          toast.error('Failed to load edit preview');
        }
      } catch (err) {
        console.error('[AIAssist] pending-edits fetch error:', err);
        toast.error('Failed to load edit preview');
      }

      // Trigger the review panel
      useEditorStore.getState().setReviewEdits(true);

      // Clear edit state
      setPendingEdits(null);
      setEditDirection(null);
    } catch (err) {
      console.error('[AIAssist] handleApplyEdits exception:', err);
      toast.error('Failed to apply edits');
    } finally {
      setApplyingEdits(false);
    }
  }, [pendingEdits, documentId]);

  const handleCancelEdits = useCallback(() => {
    setPendingEdits(null);
    setEditDirection(null);
  }, []);

  const handleChatKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleChat();
      }
    },
    [handleChat]
  );

  return (
    <div className="flex flex-col h-full">
      {/* Selection-based tools (upper section) */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-4">
          {/* Selection tools */}
          {selectedText && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Sparkles className="h-3 w-3" />
                Selection Tools
              </div>

              <div className="rounded-md border p-3 space-y-3">
                {loading ? (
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
                      <p
                        className="text-sm text-foreground border rounded p-2 bg-muted/30 dark:bg-black line-clamp-3"
                        title={selectedText}
                      >
                        &ldquo;
                        {selectedText.length > 150
                          ? selectedText.slice(0, 150) + '...'
                          : selectedText}
                        &rdquo;
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Actions</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleAction('rewrite')}
                        >
                          <Wand2 className="h-3.5 w-3.5 mr-1" />
                          Rewrite
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleAction('expand')}
                        >
                          <Expand className="h-3.5 w-3.5 mr-1" />
                          Expand
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleAction('shorten')}
                        >
                          <Shrink className="h-3.5 w-3.5 mr-1" />
                          Shorten
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleAction('fix_grammar')}
                        >
                          <SpellCheck className="h-3.5 w-3.5 mr-1" />
                          Fix Grammar
                        </Button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">
                        Custom instruction
                      </p>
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
          )}

          {/* Chat messages area */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MessageSquare className="h-3 w-3" />
              AI Chat
            </div>

            {chatMessages.length === 0 && !selectedText && (
              <div className="text-center py-8">
                <Wand2 className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm font-medium">Ask AI anything about your document</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Give direction, ask questions, or request changes. You can also highlight text in the editor for targeted edits.
                </p>
              </div>
            )}

            {chatMessages.map((msg, i) => (
              <div key={i}>
                <div
                  className={`rounded-md p-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary/10 dark:bg-primary/20 ml-4'
                      : 'bg-muted/50 dark:bg-muted/30 mr-4'
                  }`}
                >
                  <p className="text-[10px] font-medium text-muted-foreground mb-1">
                    {msg.role === 'user' ? 'You' : 'AI'}
                  </p>
                  <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                </div>
                {/* Apply to Document button for assistant messages */}
                {msg.role === 'assistant' && msg.direction && (
                  <div className="mr-4 mt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs w-full"
                      disabled={editLoading || applyingEdits}
                      onClick={() => handleGenerateEdits(msg.direction!)}
                    >
                      {editLoading && editDirection === msg.direction ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          Generating edits...
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 mr-1" />
                          Apply to Document
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            ))}

            {/* Pending edits preview */}
            {pendingEdits && pendingEdits.length > 0 && (
              <div className="rounded-md border p-3 space-y-2 mr-4 bg-muted/20">
                <p className="text-xs font-medium">
                  {pendingEdits.length} proposed edit{pendingEdits.length !== 1 ? 's' : ''}
                </p>
                <div className="space-y-1">
                  {pendingEdits.map((edit, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {edit.edit_type === 'modify_section' ? (
                        <FileEdit className="h-3 w-3 text-blue-500 shrink-0" />
                      ) : (
                        <FilePlus className="h-3 w-3 text-green-500 shrink-0" />
                      )}
                      <span className="truncate">{edit.section_title}</span>
                      <Badge variant="outline" className="text-[9px] shrink-0">
                        {edit.edit_type === 'modify_section' ? 'modify' : 'new'}
                      </Badge>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    className="flex-1 h-7 text-xs"
                    disabled={applyingEdits}
                    onClick={handleApplyEdits}
                  >
                    {applyingEdits ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Applying...
                      </>
                    ) : (
                      <>
                        <CheckIcon className="h-3 w-3 mr-1" />
                        Apply Changes
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    disabled={applyingEdits}
                    onClick={handleCancelEdits}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {chatLoading && (
              <div className="flex items-center gap-2 py-2 px-3 bg-muted/30 rounded-md mr-4">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Thinking...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        </div>
      </ScrollArea>

      {/* Chat input bar — always visible at bottom */}
      <div className="border-t p-2 shrink-0">
        <div className="flex gap-1.5 items-end">
          <Textarea
            ref={chatInputRef}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleChatKeyDown}
            placeholder="Give direction or ask a question..."
            className="min-h-[36px] max-h-[120px] text-xs resize-none dark:bg-black"
            rows={1}
            disabled={chatLoading}
          />
          <Button
            size="sm"
            className="h-9 w-9 shrink-0 p-0"
            disabled={!chatInput.trim() || chatLoading}
            onClick={handleChat}
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
        {selectedText && (
          <p className="text-[10px] text-muted-foreground mt-1 px-0.5">
            Tip: Your message will include document context. To edit specific text, use the selection tools above.
          </p>
        )}
      </div>
    </div>
  );
}

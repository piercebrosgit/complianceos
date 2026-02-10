'use client';

import { useState, useCallback } from 'react';
import { Upload, Link2, StickyNote, X, FileText, Trash2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useCreationStore, type ContextSource } from '@/lib/stores/creation-store';

export function ContextDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { contextSources, addContextSource, updateContextSource, removeContextSource } =
    useCreationStore();
  const [urlInput, setUrlInput] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;

      Array.from(files).forEach((file) => {
        const sourceId = crypto.randomUUID();
        const source: ContextSource = {
          id: sourceId,
          type: 'file',
          name: file.name,
          content: '',
          fileSize: file.size,
          mimeType: file.type,
          status: 'processing',
        };
        addContextSource(source);

        // Read file content client-side
        const reader = new FileReader();
        reader.onload = () => {
          const text = typeof reader.result === 'string' ? reader.result : '';
          updateContextSource(sourceId, { content: text, status: 'ready' });
        };
        reader.onerror = () => {
          updateContextSource(sourceId, { status: 'error' });
        };
        reader.readAsText(file);
      });
      e.target.value = '';
    },
    [addContextSource, updateContextSource]
  );

  function handleAddUrl() {
    if (!urlInput.trim()) return;
    const source: ContextSource = {
      id: crypto.randomUUID(),
      type: 'url',
      name: urlInput,
      content: urlInput,
      url: urlInput,
      status: 'ready',
    };
    addContextSource(source);
    setUrlInput('');
  }

  function handleAddNote() {
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const source: ContextSource = {
      id: crypto.randomUUID(),
      type: 'note',
      name: noteTitle,
      content: noteContent,
      status: 'ready',
    };
    addContextSource(source);
    setNoteTitle('');
    setNoteContent('');
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    processing: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    ready: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    error: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Add Context</SheetTitle>
        </SheetHeader>

        <Tabs defaultValue="files" className="mt-4">
          <TabsList className="w-full">
            <TabsTrigger value="files" className="flex-1 min-h-[48px]">
              <Upload className="mr-2 h-4 w-4" />
              Files
            </TabsTrigger>
            <TabsTrigger value="urls" className="flex-1 min-h-[48px]">
              <Link2 className="mr-2 h-4 w-4" />
              URLs
            </TabsTrigger>
            <TabsTrigger value="notes" className="flex-1 min-h-[48px]">
              <StickyNote className="mr-2 h-4 w-4" />
              Notes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="files" className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-blue-600/50 transition-colors">
              <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground mb-2">
                Drag & drop files or click to browse
              </p>
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                accept=".pdf,.doc,.docx,.txt,.md,.csv,.json"
              />
              <Label htmlFor="file-upload">
                <Button variant="outline" asChild className="min-h-[48px]">
                  <span>Choose Files</span>
                </Button>
              </Label>
              <p className="text-xs text-muted-foreground mt-2">
                PDF, DOC, TXT, MD, CSV, JSON (max 50MB each)
              </p>
            </div>
          </TabsContent>

          <TabsContent value="urls" className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/article"
                className="min-h-[48px]"
                onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
              />
              <Button onClick={handleAddUrl} className="min-h-[48px]">
                Add
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="notes" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="note-title">Title</Label>
              <Input
                id="note-title"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title"
                className="min-h-[48px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note-content">Content</Label>
              <Textarea
                id="note-content"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Enter your notes, facts, or instructions..."
                rows={6}
              />
            </div>
            <Button onClick={handleAddNote} className="min-h-[48px]">
              Add Note
            </Button>
          </TabsContent>
        </Tabs>

        {/* Source list */}
        {contextSources.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium mb-3">
              Sources ({contextSources.length})
            </h3>
            <ScrollArea className="h-[200px]">
              <div className="space-y-2">
                {contextSources.map((source) => (
                  <div
                    key={source.id}
                    className="flex items-center gap-2 rounded-lg border p-3"
                  >
                    {source.type === 'file' && (
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    {source.type === 'url' && (
                      <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    {source.type === 'note' && (
                      <StickyNote className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="text-sm truncate flex-1">{source.name}</span>
                    <Badge
                      variant="secondary"
                      className={statusColors[source.status] || ''}
                    >
                      {source.status}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeContextSource(source.id)}
                      className="h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

'use client';

import { Plus, GripVertical, Trash2, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useCreationStore, type OutlineItem } from '@/lib/stores/creation-store';

export function ReviewOutline() {
  const { outline, addOutlineItem, updateOutlineItem, removeOutlineItem } =
    useCreationStore();

  function handleAdd() {
    addOutlineItem({
      id: crypto.randomUUID(),
      title: '',
      depth: 0,
      order: outline.length,
      parentId: null,
      contract: { purpose: '' },
    });
  }

  function handleAddChild(parentId: string, parentDepth: number) {
    addOutlineItem({
      id: crypto.randomUUID(),
      title: '',
      depth: parentDepth + 1,
      order: outline.length,
      parentId,
      contract: { purpose: '' },
    });
  }

  // Build tree structure for display
  const sortedOutline = [...outline].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Document Outline</h2>
          <p className="text-sm text-muted-foreground">
            Review and edit the document structure. Drag to reorder, or edit
            section titles and contracts.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleAdd}
          className="min-h-[48px]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Section
        </Button>
      </div>

      {sortedOutline.length > 0 ? (
        <div className="space-y-1">
          {sortedOutline.map((item) => (
            <div
              key={item.id}
              className={cn(
                'flex items-center gap-2 rounded-lg border p-3 hover:bg-accent transition-colors min-h-[48px]',
                item.depth > 0 && 'ml-' + Math.min(item.depth * 6, 24)
              )}
              style={{ marginLeft: item.depth * 24 }}
            >
              <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab shrink-0" />
              {item.depth > 0 && (
                <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
              )}
              <Input
                value={item.title}
                onChange={(e) =>
                  updateOutlineItem(item.id, { title: e.target.value })
                }
                placeholder="Section title"
                className="min-h-[36px] border-0 bg-transparent focus-visible:ring-0 px-1"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => handleAddChild(item.id, item.depth)}
                title="Add sub-section"
              >
                <Plus className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => removeOutlineItem(item.id)}
              >
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No outline yet. The AI will generate one during planning, or you can
            build it manually.
          </p>
        </div>
      )}
    </div>
  );
}

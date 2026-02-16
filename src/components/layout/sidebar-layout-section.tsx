'use client';

import { useState } from 'react';
import {
  LayoutGrid,
  ChevronDown,
  ChevronRight,
  Save,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useLayoutRegistryStore } from '@/lib/stores/layout-registry-store';

interface SidebarLayoutSectionProps {
  collapsed: boolean;
}

function LayoutContent() {
  const {
    presets,
    widgets,
    visibleWidgets,
    onSwitchPreset,
    onToggleWidget,
    onSavePreset,
    onLoadPreset,
    onDeletePreset,
    getNamedPresets,
  } = useLayoutRegistryStore();

  const [namedPresets, setNamedPresets] = useState<string[]>(() =>
    getNamedPresets ? getNamedPresets() : []
  );
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [presetName, setPresetName] = useState('');

  const refreshPresets = () => {
    if (getNamedPresets) setNamedPresets(getNamedPresets());
  };

  const handleSave = () => {
    setSaveDialogOpen(true);
  };

  const confirmSave = () => {
    if (presetName.trim() && onSavePreset) {
      onSavePreset(presetName.trim());
      refreshPresets();
    }
    setPresetName('');
    setSaveDialogOpen(false);
  };

  const handleDelete = (name: string) => {
    if (onDeletePreset) {
      onDeletePreset(name);
      refreshPresets();
    }
  };

  return (
    <div className="space-y-3">
      {/* Presets */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1.5 px-1">Presets</p>
        <div className="flex flex-col gap-0.5">
          {presets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSwitchPreset?.(preset.id)}
              className="w-full text-left text-sm px-2 py-1.5 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              {preset.label}
            </button>
          ))}
          {namedPresets.map((name) => (
            <div key={name} className="flex items-center gap-1">
              <button
                onClick={() => onLoadPreset?.(name)}
                className="flex-1 text-left text-sm px-2 py-1.5 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors truncate"
              >
                {name}
              </button>
              <button
                onClick={() => handleDelete(name)}
                className="p-1 rounded hover:bg-destructive/10"
                title="Delete preset"
                aria-label="Delete preset"
              >
                <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
              </button>
            </div>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full mt-1 h-7 text-xs justify-start gap-1.5"
          onClick={handleSave}
        >
          <Save className="h-3 w-3" />
          Save Current...
        </Button>
      </div>

      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Save Layout</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmSave();
            }}
            className="space-y-3"
          >
            <Input
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Layout name"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSaveDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!presetName.trim()}>
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Widgets */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1.5 px-1">Widgets</p>
        <div className="flex flex-col gap-0.5">
          {widgets
            .filter((w) => !w.alwaysVisible)
            .map((widget) => {
              const Icon = widget.icon;
              const isVisible = visibleWidgets.has(widget.id);
              return (
                <label
                  key={widget.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-accent cursor-pointer text-sm"
                >
                  <Checkbox
                    checked={isVisible}
                    onCheckedChange={(checked) =>
                      onToggleWidget?.(widget.id, !!checked)
                    }
                  />
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{widget.label}</span>
                </label>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export function SidebarLayoutSection({ collapsed }: SidebarLayoutSectionProps) {
  const pageId = useLayoutRegistryStore((s) => s.pageId);
  const [expanded, setExpanded] = useState(true);

  if (!pageId) return null;

  // Collapsed sidebar: icon button with popover
  if (collapsed) {
    return (
      <div className="px-2">
        <Popover>
          <PopoverTrigger asChild>
            <button
              className={cn(
                'flex items-center justify-center rounded-lg px-2 py-2 min-h-[48px] w-full transition-colors',
                'hover:bg-accent hover:text-accent-foreground text-muted-foreground'
              )}
              title="Layout"
            >
              <LayoutGrid className="h-5 w-5 shrink-0" />
            </button>
          </PopoverTrigger>
          <PopoverContent side="right" align="start" className="w-56 p-3">
            <LayoutContent />
          </PopoverContent>
        </Popover>
      </div>
    );
  }

  // Expanded sidebar: collapsible section
  return (
    <div className="px-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors min-h-[48px] w-full',
          'hover:bg-accent hover:text-accent-foreground text-muted-foreground'
        )}
      >
        <LayoutGrid className="h-5 w-5 shrink-0" />
        <span className="flex-1 text-left truncate">Layout</span>
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" />
        )}
      </button>
      {expanded && (
        <div className="pl-2 pr-1 pb-2">
          <LayoutContent />
        </div>
      )}
    </div>
  );
}

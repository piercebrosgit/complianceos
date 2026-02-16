'use client';

import { useState, useEffect } from 'react';
import { History, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/utils/api-client';

interface VersionHistoryDialogProps {
  documentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SectionWithVersions {
  id: string;
  title: string;
  version_history: {
    id: string;
    version_number: number;
    edit_source: string;
    created_at: string;
    superseded: boolean;
  }[];
}

interface SectionListItem {
  id: string;
  title: string;
  order_index: number;
}

export function VersionHistoryDialog({ documentId, open, onOpenChange }: VersionHistoryDialogProps) {
  const [sections, setSections] = useState<SectionListItem[]>([]);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [versions, setVersions] = useState<SectionWithVersions['version_history']>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    async function fetchSections() {
      const { data } = await api.get<{ sections: SectionListItem[] }>(
        `/documents/${documentId}`
      );
      if (data?.sections) {
        const sorted = [...data.sections].sort((a, b) => a.order_index - b.order_index);
        setSections(sorted);
      }
    }
    fetchSections();
  }, [open, documentId]);

  useEffect(() => {
    if (!selectedSection) {
      setVersions([]);
      return;
    }
    setLoading(true);
    async function fetchVersions() {
      const { data } = await api.get<SectionWithVersions>(
        `/documents/${documentId}/sections/${selectedSection}`
      );
      if (data?.version_history) {
        setVersions(data.version_history);
      }
      setLoading(false);
    }
    fetchVersions();
  }, [selectedSection, documentId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Version History
          </DialogTitle>
          <DialogDescription>
            Select a section to view its version history.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setSelectedSection(section.id)}
                className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                  selectedSection === section.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300'
                    : 'hover:bg-muted/50'
                }`}
              >
                {section.title}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : versions.length > 0 ? (
            <ScrollArea className="max-h-[300px]">
              <div className="space-y-2">
                {versions.map((version) => (
                  <div
                    key={version.id}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        Version {version.version_number}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(version.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {version.edit_source}
                      </Badge>
                      {version.superseded && (
                        <Badge variant="secondary" className="text-xs">
                          Superseded
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : selectedSection ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No versions found for this section.
            </p>
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Select a section above to view its history.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

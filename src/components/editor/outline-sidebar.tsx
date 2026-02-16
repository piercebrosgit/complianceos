'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  List,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useEditorStore, type ValidationSectionSummary } from '@/lib/stores/editor-store';
import { scrollToSection } from '@/lib/utils/editor-sections';
import { api } from '@/lib/utils/api-client';

interface SectionInfo {
  id: string;
  title: string;
  depth?: number;
}

interface OutlineSidebarProps {
  sections: SectionInfo[];
  documentId: string;
}

interface ValidationReport {
  per_section?: Array<{
    sectionId: string;
    checks: Array<{ passed: boolean; severity: string }>;
  }>;
}

export function OutlineSidebar({ sections, documentId }: OutlineSidebarProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [fetchedBadges, setFetchedBadges] = useState<Map<string, ValidationSectionSummary>>(new Map());

  // Live validation summary from editor store (takes priority over fetched)
  const validationSummary = useEditorStore((s) => s.validationSummary);

  // Fetch most recent validation report on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get<ValidationReport[]>(
          `/documents/${documentId}/validation-reports`
        );
        if (cancelled || !data || data.length === 0) return;

        const report = data[0];
        const map = new Map<string, ValidationSectionSummary>();
        for (const sr of report.per_section ?? []) {
          const errors = sr.checks.filter((c) => !c.passed && c.severity === 'error').length;
          const warnings = sr.checks.filter((c) => !c.passed && c.severity === 'warning').length;
          if (errors > 0 || warnings > 0) {
            map.set(sr.sectionId, { errors, warnings });
          }
        }
        setFetchedBadges(map);
      } catch {
        // Silently ignore — badges are optional
      }
    })();
    return () => { cancelled = true; };
  }, [documentId]);

  // Use live store data if available, otherwise fall back to fetched
  const badgeMap = validationSummary?.perSection ?? fetchedBadges;

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleClick = useCallback((sectionId: string) => {
    setActiveSectionId(sectionId);
    scrollToSection(sectionId);
  }, []);

  // Track which section is currently visible via IntersectionObserver
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-section-id]');
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = (entry.target as HTMLElement).getAttribute('data-section-id');
            if (id) setActiveSectionId(id);
          }
        }
      },
      { threshold: 0.3 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  // Build parent-child relationships based on depth
  const childrenMap = new Map<string, string[]>();
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    const depth = section.depth ?? 1;
    const children: string[] = [];
    for (let j = i + 1; j < sections.length; j++) {
      const nextDepth = sections[j].depth ?? 1;
      if (nextDepth <= depth) break;
      if (nextDepth === depth + 1) {
        children.push(sections[j].id);
      }
    }
    if (children.length > 0) {
      childrenMap.set(section.id, children);
    }
  }

  // Determine which sections are hidden because a parent is collapsed
  const hiddenIds = new Set<string>();
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (hiddenIds.has(section.id)) continue;
    if (collapsedIds.has(section.id)) {
      const depth = section.depth ?? 1;
      for (let j = i + 1; j < sections.length; j++) {
        if ((sections[j].depth ?? 1) <= depth) break;
        hiddenIds.add(sections[j].id);
      }
    }
  }

  // Word counts from editor DOM
  const wordCounts = new Map<string, number>();
  if (typeof document !== 'undefined') {
    const els = document.querySelectorAll<HTMLElement>('[data-section-id]');
    els.forEach((el) => {
      const id = el.getAttribute('data-section-id');
      if (id) {
        const text = el.textContent ?? '';
        wordCounts.set(id, text.split(/\s+/).filter(Boolean).length);
      }
    });
  }

  if (sections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center">
        <List className="h-8 w-8 text-muted-foreground/40 mb-2" />
        <p className="text-sm font-medium">No sections yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Generate or import a document to see the outline.
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-3 space-y-0.5">
        <p className="text-xs font-medium text-muted-foreground mb-2">
          {sections.length} section{sections.length !== 1 ? 's' : ''}
        </p>
        {sections.map((section) => {
          if (hiddenIds.has(section.id)) return null;
          const depth = section.depth ?? 1;
          const hasChildren = childrenMap.has(section.id);
          const isCollapsed = collapsedIds.has(section.id);
          const isActive = activeSectionId === section.id;
          const wordCount = wordCounts.get(section.id);
          const indent = Math.max(0, depth - 1) * 16;
          const badge = badgeMap.get(section.id);

          return (
            <div
              key={section.id}
              className={`flex items-center gap-1 rounded px-1.5 py-1 text-[12px] hover:bg-muted/50 cursor-pointer transition-colors ${
                isActive ? 'bg-muted font-medium' : ''
              }`}
              style={{ paddingLeft: `${6 + indent}px` }}
            >
              {/* Collapse toggle */}
              {hasChildren ? (
                <button
                  className="shrink-0 p-0.5 hover:bg-muted rounded"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCollapse(section.id);
                  }}
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  )}
                </button>
              ) : (
                <span className="w-4 shrink-0" />
              )}

              {/* Section title - click to navigate */}
              <button
                className="flex-1 text-left truncate"
                onClick={() => handleClick(section.id)}
                title={section.title}
              >
                {section.title}
              </button>

              {/* Validation badges */}
              {badge && badge.errors > 0 && (
                <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5 shrink-0">
                  {badge.errors}
                </Badge>
              )}
              {badge && badge.warnings > 0 && (
                <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5 shrink-0 border-yellow-600 text-yellow-600">
                  {badge.warnings}
                </Badge>
              )}

              {/* Word count badge */}
              {wordCount != null && wordCount > 0 && (
                <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 shrink-0">
                  {wordCount.toLocaleString()}w
                </Badge>
              )}
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}

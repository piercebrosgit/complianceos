'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ListTree,
  ChevronDown,
  ChevronRight,
  List,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { useEditorStore, type ValidationSectionSummary } from '@/lib/stores/editor-store';
import { scrollToIssue } from '@/lib/utils/editor-sections';
import { extractDetailItems } from '@/lib/utils/validation-helpers';
import { getValidationProfile, type DocTypeId } from '@/lib/constants/doc-types';

interface SectionInfo {
  id: string;
  title: string;
  depth?: number;
}

interface OutlineSidebarProps {
  sections: SectionInfo[];
  documentId: string;
  docType?: string;
}

interface ValidationReport {
  per_section?: Array<{
    sectionId: string;
    checks: Array<{ passed: boolean; severity: string }>;
  }>;
}

export function OutlineSidebar({ sections, documentId, docType }: OutlineSidebarProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [fetchedBadges, setFetchedBadges] = useState<Map<string, ValidationSectionSummary>>(new Map());

  // Live validation summary from editor store (takes priority over fetched)
  const validationSummary = useEditorStore((s) => s.validationSummary);
  const validationResults = useEditorStore((s) => s.validationResults);

  // Fetch most recent validation report on mount (best-effort; errors are silently ignored)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/v1/documents/${documentId}/validation-reports`);
        if (!res.ok || cancelled) return;
        const json = await res.json();
        const reports = json.data as ValidationReport[] | undefined;
        if (cancelled || !reports || reports.length === 0) return;

        const report = reports[0];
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
    scrollToIssue(sectionId);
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

  // Word counts from editor DOM — headings have data-section-id,
  // section body is the subsequent siblings until the next same-or-higher heading.
  const wordCounts = new Map<string, number>();
  if (typeof document !== 'undefined') {
    const headings = document.querySelectorAll<HTMLElement>('[data-section-id]');
    headings.forEach((heading) => {
      const id = heading.getAttribute('data-section-id');
      if (!id) return;
      let text = '';
      const headingNum = parseInt(heading.tagName.charAt(1));
      let next = heading.nextElementSibling;
      while (next) {
        const nextEl = next as HTMLElement;
        if (/^H[1-6]$/i.test(nextEl.tagName)) {
          const nextNum = parseInt(nextEl.tagName.charAt(1));
          if (nextNum <= headingNum) break;
        }
        text += ' ' + (nextEl.textContent ?? '');
        next = next.nextElementSibling;
      }
      wordCounts.set(id, text.split(/\s+/).filter(Boolean).length);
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
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1.5 px-3 py-2.5 border-b">
        <ListTree className="h-4 w-4" />
        <span className="text-sm font-semibold">Outline</span>
        <span className="text-xs text-muted-foreground ml-auto">{sections.length}</span>
      </div>
      <ScrollArea className="flex-1 min-h-0">
      <div className="p-3 space-y-0.5">
        {sections.map((section) => {
          if (hiddenIds.has(section.id)) return null;
          const depth = section.depth ?? 1;
          const hasChildren = childrenMap.has(section.id);
          const isCollapsed = collapsedIds.has(section.id);
          const isActive = activeSectionId === section.id;
          const wordCount = wordCounts.get(section.id);
          const indent = Math.max(0, depth - 1) * 16;
          const badge = badgeMap.get(section.id);

          // Get failing checks for this section from per-section results
          const perSectionIssues = validationResults?.perSection
            ?.find((s) => s.sectionId === section.id)
            ?.checks.filter((c) => !c.passed) ?? [];

          // Get issues from document-level checks referencing this section
          const docLevelIssues: Array<{ name: string; severity: string; description: string }> = [];
          for (const check of validationResults?.documentLevel ?? []) {
            if (check.passed) continue;
            for (const item of extractDetailItems(check)) {
              if (item.sectionId === section.id || item.relatedSectionId === section.id) {
                docLevelIssues.push({ name: check.name, severity: check.severity, description: item.description });
              }
            }
          }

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

              {/* Validation badges with popover */}
              {badge && (badge.errors > 0 || badge.warnings > 0) && (
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {badge.errors > 0 && (
                        <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5">
                          {badge.errors}
                        </Badge>
                      )}
                      {badge.warnings > 0 && (
                        <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5 border-yellow-600 text-yellow-600">
                          {badge.warnings}
                        </Badge>
                      )}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent side="left" align="start" className="w-64 p-0">
                    <div className="p-2 border-b">
                      <p className="text-xs font-medium truncate">{section.title}</p>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {(perSectionIssues.length > 0 || docLevelIssues.length > 0) ? (
                        <>
                          {perSectionIssues.map((check, idx) => {
                            const firstItem = extractDetailItems(check)[0];
                            return (
                              <button
                                key={`ps-${idx}`}
                                className="flex items-start gap-1.5 w-full p-2 text-left text-xs hover:bg-muted/50 border-b last:border-b-0"
                                onClick={() => scrollToIssue(section.id, firstItem?.description)}
                              >
                                {check.severity === 'error' ? (
                                  <XCircle className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />
                                ) : (
                                  <AlertTriangle className="h-3.5 w-3.5 text-yellow-600 shrink-0 mt-0.5" />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-[11px] capitalize">
                                    {check.name.replace(/_/g, ' ')}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground line-clamp-2">
                                    {check.message}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                          {docLevelIssues.map((issue, idx) => (
                            <button
                              key={`dl-${idx}`}
                              className="flex items-start gap-1.5 w-full p-2 text-left text-xs hover:bg-muted/50 border-b last:border-b-0"
                              onClick={() => scrollToIssue(section.id, issue.description)}
                            >
                              {issue.severity === 'error' ? (
                                <XCircle className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5 text-yellow-600 shrink-0 mt-0.5" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-[11px] capitalize">
                                  {issue.name.replace(/_/g, ' ')}
                                </p>
                                <p className="text-[10px] text-muted-foreground line-clamp-2">
                                  {issue.description}
                                </p>
                              </div>
                            </button>
                          ))}
                        </>
                      ) : (
                        <div className="p-2 text-[11px] text-muted-foreground">
                          {badge.errors} error{badge.errors !== 1 ? 's' : ''}, {badge.warnings} warning{badge.warnings !== 1 ? 's' : ''}
                        </div>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              )}

              {/* Word count badge */}
              {wordCount != null && wordCount > 0 && getValidationProfile((docType ?? 'custom') as DocTypeId).showWordCount && (
                <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 shrink-0">
                  {wordCount.toLocaleString()}w
                </Badge>
              )}
            </div>
          );
        })}
      </div>
      </ScrollArea>
    </div>
  );
}

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronRight,
  Loader2,
  Play,
  RefreshCw,
  Crosshair,
  Sparkles,
  Check as CheckIcon,
  Save,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ALL_CHECKS, getDefaultChecks, getDefaultCheckParams } from '@/components/validation/check-selection-sidebar';
import { FixDiffView } from '@/components/validation/fix-diff-view';
import type { DocumentOrigin } from '@/types/database';
import type { ValidationCheck } from '@/types/generation';
import { api } from '@/lib/utils/api-client';
import { scrollToIssue, extractSectionContent } from '@/lib/utils/editor-sections';
import { mapCheckToFix } from '@/lib/utils/validation-fix-mapper';
import { extractDetailItems, type DetailItem } from '@/lib/utils/validation-helpers';
import { useEditorStore } from '@/lib/stores/editor-store';

interface ValidationSidebarProps {
  documentId: string;
  origin: DocumentOrigin;
  sections: Array<{ id: string; title: string }>;
  editor: Editor | null;
  autoRun?: boolean;
  docType?: string;
}

interface PerSectionResult {
  sectionId: string;
  sectionTitle: string;
  checks: ValidationCheck[];
}

interface ValidationResults {
  documentLevel: ValidationCheck[];
  results: PerSectionResult[];
  tokenUsage?: { promptTokens: number; completionTokens: number };
}

interface FixSuggestion {
  issueKey: string;
  sectionId: string;
  original: string;
  suggestedText: string;
}

const DOCUMENT_CHECK_IDS = new Set(
  ALL_CHECKS.filter((c) => c.group === 'document').map((c) => c.id)
);

export function ValidationSidebar({
  documentId,
  origin,
  sections,
  editor,
  autoRun = false,
  docType,
}: ValidationSidebarProps) {
  const [selectedChecks, setSelectedChecks] = useState<Set<string>>(
    () => getDefaultChecks(origin, docType)
  );
  const [checkParams, setCheckParams] = useState<Record<string, Record<string, string>>>(
    () => getDefaultCheckParams(docType)
  );
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<ValidationResults | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [fixSuggestion, setFixSuggestion] = useState<FixSuggestion | null>(null);
  const [savingReport, setSavingReport] = useState(false);
  const [reportSaved, setReportSaved] = useState(false);
  const [showChecks, setShowChecks] = useState(true);
  const [dismissedIssues, setDismissedIssues] = useState<Set<string>>(new Set());

  const autoRanRef = useRef(false);

  const toggleCheck = useCallback((checkId: string) => {
    setSelectedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(checkId)) next.delete(checkId);
      else next.add(checkId);
      return next;
    });
  }, []);

  const updateCheckParam = useCallback((checkId: string, paramKey: string, value: string) => {
    setCheckParams((prev) => ({
      ...prev,
      [checkId]: { ...prev[checkId], [paramKey]: value },
    }));
  }, []);

  const toggleSection = useCallback((sectionId: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  }, []);

  const runValidation = useCallback(async () => {
    setIsRunning(true);
    setResults(null);
    setReportSaved(false);
    setDismissedIssues(new Set());
    try {
      const checksToRun = origin === 'uploaded'
        ? Array.from(selectedChecks).filter((id) => !DOCUMENT_CHECK_IDS.has(id))
        : Array.from(selectedChecks);
      const { data, error } = await api.post<ValidationResults>(
        `/documents/${documentId}/validate`,
        { checks: checksToRun, checkParams }
      );
      if (error) {
        console.error('Validation failed:', error);
      } else if (data) {
        setResults(data);
        const sectionsWithIssues = new Set(
          (data.results ?? [])
            .filter((r) => r.checks.some((c) => !c.passed))
            .map((r) => r.sectionId)
        );
        setExpandedSections(sectionsWithIssues);

        // Push per-section error/warning counts to editor store for outline badges
        const perSection = new Map<string, { errors: number; warnings: number }>();
        for (const sr of data.results ?? []) {
          for (const c of sr.checks) {
            if (c.passed) continue;
            const items = extractDetailItems(c);
            const count = Math.max(items.length, 1);
            const existing = perSection.get(sr.sectionId) ?? { errors: 0, warnings: 0 };
            if (c.severity === 'error') existing.errors += count;
            else existing.warnings += count;
            perSection.set(sr.sectionId, existing);
          }
        }

        // Also aggregate document-level issues into per-section badges
        for (const check of data.documentLevel ?? []) {
          if (check.passed) continue;
          const items = extractDetailItems(check);
          for (const item of items) {
            if (!item.sectionId) continue;
            const existing = perSection.get(item.sectionId) ?? { errors: 0, warnings: 0 };
            if (check.severity === 'error') existing.errors++;
            else existing.warnings++;
            perSection.set(item.sectionId, existing);

            // Also count against relatedSectionId (e.g. duplication affects both sections)
            if (item.relatedSectionId) {
              const related = perSection.get(item.relatedSectionId) ?? { errors: 0, warnings: 0 };
              if (check.severity === 'error') related.errors++;
              else related.warnings++;
              perSection.set(item.relatedSectionId, related);
            }
          }
        }
        useEditorStore.getState().setValidationSummary({ perSection });

        // Push full validation results to store for outline popover
        useEditorStore.getState().setValidationResults({
          perSection: data.results ?? [],
          documentLevel: data.documentLevel,
        });

        // Auto-collapse checks when there are issues
        let totalIssues = 0;
        for (const c of [...(data.documentLevel ?? []), ...(data.results ?? []).flatMap((r) => r.checks)]) {
          if (!c.passed) totalIssues += Math.max(extractDetailItems(c).length, 1);
        }
        if (totalIssues > 0) {
          setShowChecks(false);
        }
      }
    } finally {
      setIsRunning(false);
    }
  }, [documentId, selectedChecks, checkParams, origin]);

  // Auto-run on mount when autoRun is true
  useEffect(() => {
    if (autoRun && !autoRanRef.current && !results && !isRunning) {
      autoRanRef.current = true;
      runValidation();
    }
  }, [autoRun, results, isRunning, runValidation]);

  const handleGoTo = useCallback((sectionId: string, message?: string) => {
    scrollToIssue(sectionId, message);
  }, []);

  const handleAIFix = useCallback(
    async (sectionId: string, check: ValidationCheck, issueKeyOverride?: string) => {
      const issueKey = issueKeyOverride ?? `${sectionId}-${check.name}`;
      setFixingIssueId(issueKey);

      try {
        const extracted = extractSectionContent();
        const sectionContent = extracted.find((s) => s.sectionId === sectionId);
        if (!sectionContent) {
          console.error('Could not find section content in editor');
          return;
        }

        const fix = mapCheckToFix(check.name, check.message, check.details);

        const { data, error } = await api.post<{ suggested: string }>(
          '/ai/inline',
          {
            action: fix.action,
            selectedText: sectionContent.text,
            customInstruction: fix.instruction,
          }
        );

        if (error || !data) {
          console.error('AI fix failed:', error);
          return;
        }

        setFixSuggestion({
          issueKey,
          sectionId,
          original: sectionContent.text,
          suggestedText: data.suggested,
        });
      } finally {
        setFixingIssueId(null);
      }
    },
    []
  );

  const handleAcceptFix = useCallback(
    async (sectionId: string, suggestedText: string) => {
      if (!editor) return;

      // The heading element has data-section-id; replace sibling content after it
      const heading = document.querySelector<HTMLElement>(
        `[data-section-id="${sectionId}"]`
      );
      if (heading) {
        // Remove existing sibling content (until next heading of same or higher level)
        const headingNum = parseInt(heading.tagName.charAt(1));
        const toRemove: Element[] = [];
        let next = heading.nextElementSibling;
        while (next) {
          const nextEl = next as HTMLElement;
          if (/^H[1-6]$/i.test(nextEl.tagName)) {
            const nextNum = parseInt(nextEl.tagName.charAt(1));
            if (nextNum <= headingNum) break;
          }
          toRemove.push(next);
          next = next.nextElementSibling;
        }
        toRemove.forEach((el) => el.remove());

        // Insert new content after the heading
        const temp = document.createElement('div');
        temp.innerHTML = suggestedText;
        const parent = heading.parentNode;
        const insertBefore = heading.nextSibling;
        while (temp.firstChild) {
          parent?.insertBefore(temp.firstChild, insertBefore);
        }
      }

      await api.post(`/documents/${documentId}/sections/${sectionId}/versions`, {
        content: suggestedText,
        edit_source: 'ai',
      });

      setFixSuggestion(null);
    },
    [editor, documentId]
  );

  const handleRejectFix = useCallback(() => {
    setFixSuggestion(null);
  }, []);

  // Compute summary counts (individual issues, not check-level)
  const allChecks = results
    ? [
        ...results.documentLevel,
        ...(results.results ?? []).flatMap((r) => r.checks),
      ]
    : [];

  let errorCount = 0;
  let warningCount = 0;
  let passedCount = 0;

  for (const check of allChecks) {
    if (check.passed) { passedCount++; continue; }
    const items = extractDetailItems(check);
    // Filter out dismissed issues from the count
    const undismissedItems = items.filter((_, idx) => {
      const key = `${check.name}-${idx}`;
      return !dismissedIssues.has(key);
    });
    const count = Math.max(undismissedItems.length, items.length === 0 ? 1 : 0);
    if (check.severity === 'error') errorCount += count;
    else warningCount += count;
  }

  const dismissIssue = useCallback((key: string) => {
    setDismissedIssues((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  // Save validation report snapshot
  const handleSaveReport = useCallback(async () => {
    if (!results) return;
    setSavingReport(true);
    try {
      await api.post(`/documents/${documentId}/validation-reports`, {
        checks_run: Array.from(selectedChecks),
        document_level: results.documentLevel,
        per_section: results.results,
        error_count: errorCount,
        warning_count: warningCount,
        passed_count: passedCount,
        token_usage: results.tokenUsage ?? null,
      });
      setReportSaved(true);
    } catch {
      console.error('Failed to save report');
    } finally {
      setSavingReport(false);
    }
  }, [results, documentId, selectedChecks, errorCount, warningCount, passedCount]);

  const isUploaded = origin === 'uploaded';
  const effectiveCheckCount = isUploaded
    ? [...selectedChecks].filter((id) => !DOCUMENT_CHECK_IDS.has(id)).length
    : selectedChecks.size;
  const universalChecks = ALL_CHECKS.filter((c) => c.group === 'universal');
  const documentChecks = ALL_CHECKS.filter((c) => c.group === 'document');

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-4">
          {/* Collapsible check selection */}
          <div>
            <button
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground w-full"
              onClick={() => setShowChecks((v) => !v)}
            >
              {showChecks ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              Checks ({effectiveCheckCount} selected)
            </button>

            {showChecks && (
              <div className="mt-2 space-y-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Universal</p>
                  <div className="space-y-1">
                    {universalChecks.map((check) => (
                      <div key={check.id}>
                        <label
                          className="flex items-center gap-2 text-xs cursor-pointer py-0.5"
                        >
                          <Checkbox
                            checked={selectedChecks.has(check.id)}
                            onCheckedChange={() => toggleCheck(check.id)}
                            disabled={isRunning}
                            className="h-3.5 w-3.5"
                          />
                          <span className="flex-1">{check.label}</span>
                          {check.isLlm && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">LLM</Badge>
                          )}
                        </label>
                        {check.options && selectedChecks.has(check.id) && (
                          <div className="ml-6 mt-1 mb-1 flex items-center gap-2">
                            {check.options.map((opt) => (
                              <div key={opt.paramKey} className="flex items-center gap-1">
                                <span className="text-[10px] text-muted-foreground whitespace-nowrap">{opt.label}</span>
                                <input
                                  type="number"
                                  min={opt.min}
                                  max={opt.max}
                                  value={checkParams[check.id]?.[opt.paramKey] ?? opt.defaultValue}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === '' || (/^\d+$/.test(val) && Number(val) >= opt.min && Number(val) <= opt.max)) {
                                      updateCheckParam(check.id, opt.paramKey, val);
                                    }
                                  }}
                                  disabled={isRunning}
                                  className="h-6 w-16 rounded border bg-background px-1.5 text-[10px] text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Document</p>
                  <div className="space-y-1">
                    {documentChecks.map((check) => (
                      <label
                        key={check.id}
                        className={`flex items-center gap-2 text-xs py-0.5 ${
                          isUploaded ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <Checkbox
                          checked={selectedChecks.has(check.id) && !isUploaded}
                          onCheckedChange={() => !isUploaded && toggleCheck(check.id)}
                          disabled={isRunning || isUploaded}
                          className="h-3.5 w-3.5"
                        />
                        <span className="flex-1">{check.label}</span>
                        {check.isLlm && (
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">LLM</Badge>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Run / Re-run button */}
          <Button
            className="w-full"
            size="sm"
            onClick={runValidation}
            disabled={isRunning || effectiveCheckCount === 0}
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Running...
              </>
            ) : results ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Re-run Checks ({effectiveCheckCount})
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 mr-1.5" />
                Run Checks ({effectiveCheckCount})
              </>
            )}
          </Button>

          {/* Results */}
          {results && (
            <div className="space-y-3">
              {/* Summary bar + Save */}
              <div className="flex items-center gap-2 flex-wrap">
                {errorCount > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {errorCount} error{errorCount !== 1 ? 's' : ''}
                  </Badge>
                )}
                {warningCount > 0 && (
                  <Badge variant="outline" className="border-yellow-600 text-yellow-600 text-xs">
                    {warningCount} warning{warningCount !== 1 ? 's' : ''}
                  </Badge>
                )}
                {passedCount > 0 && (
                  <Badge variant="outline" className="border-green-600 text-green-600 text-xs">
                    {passedCount} passed
                  </Badge>
                )}
                <div className="ml-auto">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[10px] px-2"
                    onClick={handleSaveReport}
                    disabled={savingReport || reportSaved}
                  >
                    {savingReport ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : reportSaved ? (
                      <CheckIcon className="h-3 w-3 mr-1" />
                    ) : (
                      <Save className="h-3 w-3 mr-1" />
                    )}
                    {reportSaved ? 'Saved' : 'Save Report'}
                  </Button>
                </div>
              </div>

              {/* Document-level issues */}
              {results.documentLevel.filter((c) => !c.passed).length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Document-Level</p>
                  {results.documentLevel
                    .filter((c) => !c.passed)
                    .map((check, i) => (
                      <DocumentLevelCard
                        key={`doc-${i}`}
                        check={check}
                        onGoTo={handleGoTo}
                        onAIFix={handleAIFix}
                        fixingIssueId={fixingIssueId}
                        fixSuggestion={fixSuggestion}
                        onAcceptFix={handleAcceptFix}
                        onRejectFix={handleRejectFix}
                        dismissedIssues={dismissedIssues}
                        onDismiss={dismissIssue}
                      />
                    ))}
                </div>
              )}

              {/* Per-section issues */}
              {(results.results ?? []).filter((r) => r.checks.some((c) => !c.passed)).length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Per Section</p>
                  {(results.results ?? [])
                    .filter((r) => r.checks.some((c) => !c.passed))
                    .map((sectionResult) => (
                      <div key={sectionResult.sectionId} className="rounded-md border">
                        <button
                          className="flex w-full items-center gap-2 p-2 text-left text-xs hover:bg-muted/50"
                          onClick={() => toggleSection(sectionResult.sectionId)}
                        >
                          {expandedSections.has(sectionResult.sectionId) ? (
                            <ChevronDown className="h-3 w-3 shrink-0" />
                          ) : (
                            <ChevronRight className="h-3 w-3 shrink-0" />
                          )}
                          <span className="flex-1 font-medium truncate">
                            {sectionResult.sectionTitle}
                          </span>
                          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                            {sectionResult.checks.filter((c) => !c.passed).length}
                          </Badge>
                        </button>

                        {expandedSections.has(sectionResult.sectionId) && (
                          <div className="border-t divide-y">
                            {sectionResult.checks
                              .filter((c) => !c.passed)
                              .map((check, idx) => {
                                const issueKey = `${sectionResult.sectionId}-${check.name}`;
                                if (dismissedIssues.has(issueKey)) return null;
                                const isFixing = fixingIssueId === issueKey;
                                const hasSuggestion = fixSuggestion?.issueKey === issueKey;
                                const firstItem = extractDetailItems(check)[0];

                                return (
                                  <div key={idx} className="p-2 space-y-1.5">
                                    <div className="flex items-start gap-1.5">
                                      <SeverityIcon severity={check.severity} />
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1">
                                          <Badge
                                            variant="secondary"
                                            className="text-[10px] px-1 py-0 h-4 shrink-0"
                                          >
                                            {check.name.replace(/_/g, ' ')}
                                          </Badge>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground mt-0.5">
                                          {check.message}
                                        </p>
                                      </div>
                                    </div>

                                    {/* Fix suggestion with diff view */}
                                    {hasSuggestion && fixSuggestion && (
                                      <FixDiffView
                                        original={fixSuggestion.original}
                                        suggested={fixSuggestion.suggestedText}
                                        onAccept={(text) =>
                                          handleAcceptFix(fixSuggestion.sectionId, text)
                                        }
                                        onReject={handleRejectFix}
                                      />
                                    )}

                                    {/* Action buttons */}
                                    {!hasSuggestion && (
                                      <div className="flex gap-1.5">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-6 text-[10px] px-2"
                                          onClick={() => handleGoTo(sectionResult.sectionId, firstItem?.description)}
                                        >
                                          <Crosshair className="h-3 w-3 mr-1" />
                                          Go to
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-6 text-[10px] px-2"
                                          disabled={isFixing}
                                          onClick={() =>
                                            handleAIFix(sectionResult.sectionId, check)
                                          }
                                        >
                                          {isFixing ? (
                                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                          ) : (
                                            <Sparkles className="h-3 w-3 mr-1" />
                                          )}
                                          AI Fix
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-6 w-6 p-0"
                                          onClick={() => dismissIssue(issueKey)}
                                        >
                                          <X className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {/* All passed state */}
              {errorCount === 0 && warningCount === 0 && (
                <div className="text-center py-4">
                  <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <p className="text-sm font-medium">All checks passed!</p>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === 'error') return <XCircle className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />;
  if (severity === 'warning') return <AlertTriangle className="h-3.5 w-3.5 text-yellow-600 shrink-0 mt-0.5" />;
  return <CheckCircle className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" />;
}

interface DocumentLevelCardProps {
  check: ValidationCheck;
  onGoTo: (sectionId: string, message?: string) => void;
  onAIFix: (sectionId: string, check: ValidationCheck, issueKey?: string) => void;
  fixingIssueId: string | null;
  fixSuggestion: FixSuggestion | null;
  onAcceptFix: (sectionId: string, suggestedText: string) => void;
  onRejectFix: () => void;
  dismissedIssues: Set<string>;
  onDismiss: (key: string) => void;
}

function DocumentLevelCard({
  check,
  onGoTo,
  onAIFix,
  fixingIssueId,
  fixSuggestion,
  onAcceptFix,
  onRejectFix,
  dismissedIssues,
  onDismiss,
}: DocumentLevelCardProps) {
  const [expanded, setExpanded] = useState(false);

  const items = extractDetailItems(check);
  const visibleItems = items.filter((_, idx) => {
    const key = `doc-${check.name}-${idx}`;
    return !dismissedIssues.has(key);
  });

  if (visibleItems.length === 0 && items.length > 0) return null;

  return (
    <div className="rounded-md border">
      <button
        className="flex w-full items-center gap-1.5 p-2 text-left text-xs hover:bg-muted/50"
        onClick={() => setExpanded((v) => !v)}
      >
        <SeverityIcon severity={check.severity} />
        <span className="flex-1 font-medium capitalize">
          {check.name.replace(/_/g, ' ')}
        </span>
        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
          {visibleItems.length}
        </Badge>
        {expanded ? (
          <ChevronDown className="h-3 w-3" />
        ) : (
          <ChevronRight className="h-3 w-3" />
        )}
      </button>
      {expanded && (
        <div className="border-t divide-y">
          {visibleItems.length === 0 && (
            <div className="px-2 py-1.5 text-[11px] text-muted-foreground">
              <p>{check.message}</p>
            </div>
          )}
          {items.map((item, idx) => {
            const dismissKey = `doc-${check.name}-${idx}`;
            if (dismissedIssues.has(dismissKey)) return null;
            const issueKey = item.sectionId ? `doc-${check.name}-${item.sectionId}-${idx}` : null;
            const isFixing = issueKey != null && fixingIssueId === issueKey;
            const hasSuggestion = issueKey != null && fixSuggestion?.issueKey === issueKey;

            return (
              <div key={idx} className="p-2 space-y-1.5">
                <div className="text-[11px] text-muted-foreground">
                  {item.relatedSectionTitle && item.sectionTitle ? (
                    <span className="font-medium text-foreground">
                      {item.sectionTitle} ↔ {item.relatedSectionTitle}:{' '}
                    </span>
                  ) : item.sectionTitle ? (
                    <span className="font-medium text-foreground">{item.sectionTitle}: </span>
                  ) : null}
                  {item.description}
                </div>

                {/* Fix suggestion with diff view */}
                {hasSuggestion && fixSuggestion && (
                  <FixDiffView
                    original={fixSuggestion.original}
                    suggested={fixSuggestion.suggestedText}
                    onAccept={(text) =>
                      onAcceptFix(fixSuggestion.sectionId, text)
                    }
                    onReject={onRejectFix}
                  />
                )}

                {/* Action buttons */}
                {!hasSuggestion && (
                  <div className="flex gap-1.5 flex-wrap">
                    {item.sectionId && item.relatedSectionId ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          onClick={() => onGoTo(item.sectionId!, item.description)}
                        >
                          <Crosshair className="h-3 w-3 mr-1" />
                          {item.sectionTitle}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          onClick={() => onGoTo(item.relatedSectionId!, item.description)}
                        >
                          <Crosshair className="h-3 w-3 mr-1" />
                          {item.relatedSectionTitle}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          disabled={isFixing}
                          onClick={() => onAIFix(item.sectionId!, check, issueKey ?? undefined)}
                        >
                          {isFixing ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3 mr-1" />
                          )}
                          AI Fix
                        </Button>
                      </>
                    ) : item.sectionId ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          onClick={() => onGoTo(item.sectionId!, item.description)}
                        >
                          <Crosshair className="h-3 w-3 mr-1" />
                          Go to
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          disabled={isFixing}
                          onClick={() => onAIFix(item.sectionId!, check, issueKey ?? undefined)}
                        >
                          {isFixing ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3 mr-1" />
                          )}
                          AI Fix
                        </Button>
                      </>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => onDismiss(dismissKey)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


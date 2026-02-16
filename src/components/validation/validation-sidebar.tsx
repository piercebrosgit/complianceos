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
  List,
  Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ALL_CHECKS, getDefaultChecks } from '@/components/validation/check-selection-sidebar';
import { FixDiffView } from '@/components/validation/fix-diff-view';
import type { DocumentOrigin } from '@/types/database';
import type { ValidationCheck } from '@/types/generation';
import { api } from '@/lib/utils/api-client';
import { scrollToSection, extractSectionContent } from '@/lib/utils/editor-sections';
import { mapCheckToFix } from '@/lib/utils/validation-fix-mapper';
import { useEditorStore } from '@/lib/stores/editor-store';

interface ValidationSidebarProps {
  documentId: string;
  origin: DocumentOrigin;
  sections: Array<{ id: string; title: string }>;
  editor: Editor | null;
  autoRun?: boolean;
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

interface BatchFix {
  sectionId: string;
  checkName: string;
  original: string;
  suggested: string;
  accepted: boolean;
}

export function ValidationSidebar({
  documentId,
  origin,
  sections,
  editor,
  autoRun = false,
}: ValidationSidebarProps) {
  const [selectedChecks, setSelectedChecks] = useState<Set<string>>(
    () => getDefaultChecks(origin)
  );
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<ValidationResults | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [fixSuggestion, setFixSuggestion] = useState<FixSuggestion | null>(null);
  const [showSectionNav, setShowSectionNav] = useState(true);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [savingReport, setSavingReport] = useState(false);
  const [reportSaved, setReportSaved] = useState(false);

  // Batch fix state
  const [batchFixState, setBatchFixState] = useState<'idle' | 'running' | 'review'>('idle');
  const [batchFixes, setBatchFixes] = useState<BatchFix[]>([]);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  const autoRanRef = useRef(false);

  const toggleCheck = useCallback((checkId: string) => {
    setSelectedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(checkId)) next.delete(checkId);
      else next.add(checkId);
      return next;
    });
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
    try {
      const { data, error } = await api.post<ValidationResults>(
        `/documents/${documentId}/validate`,
        { checks: Array.from(selectedChecks) }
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
          const errors = sr.checks.filter((c) => !c.passed && c.severity === 'error').length;
          const warnings = sr.checks.filter((c) => !c.passed && c.severity === 'warning').length;
          if (errors > 0 || warnings > 0) {
            perSection.set(sr.sectionId, { errors, warnings });
          }
        }
        useEditorStore.getState().setValidationSummary({ perSection });
      }
    } finally {
      setIsRunning(false);
    }
  }, [documentId, selectedChecks]);

  // Auto-run on mount when autoRun is true
  useEffect(() => {
    if (autoRun && !autoRanRef.current && !results && !isRunning) {
      autoRanRef.current = true;
      runValidation();
    }
  }, [autoRun, results, isRunning, runValidation]);

  // IntersectionObserver for section highlighting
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

  const handleGoTo = useCallback((sectionId: string) => {
    scrollToSection(sectionId);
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

      const el = document.querySelector<HTMLElement>(
        `[data-section-id="${sectionId}"]`
      );
      if (el) {
        const heading = el.querySelector('h1, h2, h3, h4, h5, h6');
        const headingHtml = heading ? heading.outerHTML : '';
        el.innerHTML = headingHtml + suggestedText;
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

  // Batch AI Fix
  const collectFixableIssues = useCallback((): Array<{ sectionId: string; check: ValidationCheck; issueKey: string }> => {
    if (!results) return [];
    const issues: Array<{ sectionId: string; check: ValidationCheck; issueKey: string }> = [];

    // Per-section issues
    for (const sr of results.results ?? []) {
      for (const check of sr.checks) {
        if (!check.passed) {
          issues.push({
            sectionId: sr.sectionId,
            check,
            issueKey: `${sr.sectionId}-${check.name}`,
          });
        }
      }
    }

    // Document-level issues with sectionId in details
    for (const check of results.documentLevel) {
      if (check.passed) continue;
      const items = extractDetailItems(check);
      for (const item of items) {
        if (item.sectionId) {
          issues.push({
            sectionId: item.sectionId,
            check,
            issueKey: `doc-batch-${check.name}-${item.sectionId}`,
          });
        }
      }
    }

    // Deduplicate by sectionId (one fix per section)
    const seen = new Set<string>();
    return issues.filter((issue) => {
      if (seen.has(issue.sectionId)) return false;
      seen.add(issue.sectionId);
      return true;
    });
  }, [results]);

  const handleBatchFix = useCallback(async () => {
    const issues = collectFixableIssues();
    if (issues.length === 0) return;

    setBatchFixState('running');
    setBatchProgress({ current: 0, total: issues.length });
    const fixes: BatchFix[] = [];

    for (let i = 0; i < issues.length; i++) {
      setBatchProgress({ current: i + 1, total: issues.length });
      const { sectionId, check } = issues[i];

      try {
        const extracted = extractSectionContent();
        const sectionContent = extracted.find((s) => s.sectionId === sectionId);
        if (!sectionContent) continue;

        const fix = mapCheckToFix(check.name, check.message, check.details);
        const { data, error } = await api.post<{ suggested: string }>(
          '/ai/inline',
          {
            action: fix.action,
            selectedText: sectionContent.text,
            customInstruction: fix.instruction,
          }
        );

        if (error || !data) continue;

        fixes.push({
          sectionId,
          checkName: check.name,
          original: sectionContent.text,
          suggested: data.suggested,
          accepted: false,
        });
      } catch {
        // Skip failed fixes
      }
    }

    setBatchFixes(fixes);
    setBatchFixState('review');
  }, [collectFixableIssues]);

  const handleBatchAcceptAll = useCallback(async () => {
    if (!editor) return;
    for (const fix of batchFixes) {
      const el = document.querySelector<HTMLElement>(
        `[data-section-id="${fix.sectionId}"]`
      );
      if (el) {
        const heading = el.querySelector('h1, h2, h3, h4, h5, h6');
        const headingHtml = heading ? heading.outerHTML : '';
        el.innerHTML = headingHtml + fix.suggested;
      }
      await api.post(`/documents/${documentId}/sections/${fix.sectionId}/versions`, {
        content: fix.suggested,
        edit_source: 'ai',
      });
    }
    setBatchFixState('idle');
    setBatchFixes([]);
  }, [editor, documentId, batchFixes]);

  const handleBatchToggle = useCallback((index: number) => {
    setBatchFixes((prev) =>
      prev.map((f, i) => (i === index ? { ...f, accepted: !f.accepted } : f))
    );
  }, []);

  const handleBatchAcceptSelected = useCallback(async () => {
    if (!editor) return;
    for (const fix of batchFixes.filter((f) => f.accepted)) {
      const el = document.querySelector<HTMLElement>(
        `[data-section-id="${fix.sectionId}"]`
      );
      if (el) {
        const heading = el.querySelector('h1, h2, h3, h4, h5, h6');
        const headingHtml = heading ? heading.outerHTML : '';
        el.innerHTML = headingHtml + fix.suggested;
      }
      await api.post(`/documents/${documentId}/sections/${fix.sectionId}/versions`, {
        content: fix.suggested,
        edit_source: 'ai',
      });
    }
    setBatchFixState('idle');
    setBatchFixes([]);
  }, [editor, documentId, batchFixes]);

  const handleBatchDismiss = useCallback(() => {
    setBatchFixState('idle');
    setBatchFixes([]);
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
  }, [results, documentId, selectedChecks]);

  // Compute summary counts
  const allChecks = results
    ? [
        ...results.documentLevel,
        ...(results.results ?? []).flatMap((r) => r.checks),
      ]
    : [];

  const errorCount = allChecks.filter((c) => !c.passed && c.severity === 'error').length;
  const warningCount = allChecks.filter((c) => !c.passed && c.severity === 'warning').length;
  const passedCount = allChecks.filter((c) => c.passed).length;

  const fixableCount = collectFixableIssues().length;

  const isUploaded = origin === 'uploaded';
  const universalChecks = ALL_CHECKS.filter((c) => c.group === 'universal');
  const documentChecks = ALL_CHECKS.filter((c) => c.group === 'document');

  // Word counts per section from editor DOM
  const sectionWordCounts = new Map<string, number>();
  if (typeof document !== 'undefined') {
    const els = document.querySelectorAll<HTMLElement>('[data-section-id]');
    els.forEach((el) => {
      const id = el.getAttribute('data-section-id');
      if (id) {
        const text = el.textContent ?? '';
        sectionWordCounts.set(id, text.split(/\s+/).filter(Boolean).length);
      }
    });
  }

  // Issue counts per section from results
  const sectionIssueCounts = new Map<string, number>();
  if (results) {
    for (const sr of results.results ?? []) {
      sectionIssueCounts.set(sr.sectionId, sr.checks.filter((c) => !c.passed).length);
    }
  }

  // Batch fix review screen
  if (batchFixState === 'review') {
    return (
      <div className="flex flex-col h-full">
        <div className="border-b p-3 flex items-center justify-between">
          <h3 className="font-semibold text-sm">Review Fixes ({batchFixes.length})</h3>
          <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={handleBatchDismiss}>
            Dismiss
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-3 space-y-3">
            {batchFixes.map((fix, i) => {
              const sectionTitle = sections.find((s) => s.id === fix.sectionId)?.title ?? fix.sectionId.slice(0, 8);
              return (
                <div key={i} className="rounded-md border p-2 space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={fix.accepted}
                      onCheckedChange={() => handleBatchToggle(i)}
                      className="h-3.5 w-3.5"
                    />
                    <span className="text-xs font-medium truncate">{sectionTitle}</span>
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                      {fix.checkName.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <FixDiffView
                    original={fix.original}
                    suggested={fix.suggested}
                    onAccept={async (text) => {
                      // Accept single fix inline
                      const el = document.querySelector<HTMLElement>(
                        `[data-section-id="${fix.sectionId}"]`
                      );
                      if (el) {
                        const heading = el.querySelector('h1, h2, h3, h4, h5, h6');
                        const headingHtml = heading ? heading.outerHTML : '';
                        el.innerHTML = headingHtml + text;
                      }
                      await api.post(`/documents/${documentId}/sections/${fix.sectionId}/versions`, {
                        content: text,
                        edit_source: 'ai',
                      });
                      setBatchFixes((prev) => prev.filter((_, idx) => idx !== i));
                      if (batchFixes.length <= 1) {
                        setBatchFixState('idle');
                      }
                    }}
                    onReject={() => {
                      setBatchFixes((prev) => prev.filter((_, idx) => idx !== i));
                      if (batchFixes.length <= 1) {
                        setBatchFixState('idle');
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </ScrollArea>
        <div className="border-t p-3 flex gap-2">
          <Button size="sm" className="flex-1" onClick={handleBatchAcceptAll}>
            <CheckIcon className="h-3 w-3 mr-1" />
            Accept All
          </Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={handleBatchAcceptSelected}>
            Accept Selected ({batchFixes.filter((f) => f.accepted).length})
          </Button>
        </div>
      </div>
    );
  }

  // Batch fix running screen
  if (batchFixState === 'running') {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 space-y-3">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-sm font-medium">Fixing {batchProgress.current} of {batchProgress.total}...</p>
        <p className="text-xs text-muted-foreground">Processing AI fixes for each section</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {/* Section Navigator */}
          <div>
            <button
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground w-full"
              onClick={() => setShowSectionNav((v) => !v)}
            >
              {showSectionNav ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              <List className="h-3 w-3" />
              Sections ({sections.length})
            </button>
            {showSectionNav && (
              <div className="mt-1.5 space-y-0.5">
                {sections.map((section) => {
                  const isActive = activeSectionId === section.id;
                  const wordCount = sectionWordCounts.get(section.id);
                  const issueCount = sectionIssueCounts.get(section.id) ?? 0;
                  return (
                    <button
                      key={section.id}
                      className={`flex items-center gap-1.5 w-full text-left text-[11px] rounded px-1.5 py-1 hover:bg-muted/50 ${
                        isActive ? 'bg-muted font-medium' : ''
                      }`}
                      onClick={() => handleGoTo(section.id)}
                    >
                      <span className="flex-1 truncate">{section.title}</span>
                      {wordCount != null && (
                        <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 shrink-0">
                          {wordCount.toLocaleString()}w
                        </Badge>
                      )}
                      {issueCount > 0 && (
                        <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5 shrink-0">
                          {issueCount}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Check selection */}
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Universal</p>
              <div className="space-y-1">
                {universalChecks.map((check) => (
                  <label
                    key={check.id}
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

          {/* Run / Re-run button */}
          <Button
            className="w-full"
            size="sm"
            onClick={runValidation}
            disabled={isRunning || selectedChecks.size === 0}
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Running...
              </>
            ) : results ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Re-run Checks ({selectedChecks.size})
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 mr-1.5" />
                Run Checks ({selectedChecks.size})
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

              {/* Batch Fix All button */}
              {fixableCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleBatchFix}
                  disabled={batchFixState !== 'idle'}
                >
                  <Wrench className="h-3.5 w-3.5 mr-1.5" />
                  Fix All ({fixableCount})
                </Button>
              )}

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
                                const isFixing = fixingIssueId === issueKey;
                                const hasSuggestion = fixSuggestion?.issueKey === issueKey;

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
                                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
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
                                          onClick={() => handleGoTo(sectionResult.sectionId)}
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
  onGoTo: (sectionId: string) => void;
  onAIFix: (sectionId: string, check: ValidationCheck, issueKey?: string) => void;
  fixingIssueId: string | null;
  fixSuggestion: FixSuggestion | null;
  onAcceptFix: (sectionId: string, suggestedText: string) => void;
  onRejectFix: () => void;
}

function DocumentLevelCard({
  check,
  onGoTo,
  onAIFix,
  fixingIssueId,
  fixSuggestion,
  onAcceptFix,
  onRejectFix,
}: DocumentLevelCardProps) {
  const [expanded, setExpanded] = useState(false);

  const items = extractDetailItems(check);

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
          {items.length}
        </Badge>
        {expanded ? (
          <ChevronDown className="h-3 w-3" />
        ) : (
          <ChevronRight className="h-3 w-3" />
        )}
      </button>
      {expanded && (
        <div className="border-t divide-y">
          {items.length === 0 && (
            <div className="px-2 py-1.5 text-[11px] text-muted-foreground">
              <p>{check.message}</p>
            </div>
          )}
          {items.map((item, idx) => {
            const issueKey = item.sectionId ? `doc-${check.name}-${item.sectionId}-${idx}` : null;
            const isFixing = issueKey != null && fixingIssueId === issueKey;
            const hasSuggestion = issueKey != null && fixSuggestion?.issueKey === issueKey;

            return (
              <div key={idx} className="p-2 space-y-1.5">
                <div className="text-[11px] text-muted-foreground">
                  {item.sectionTitle && (
                    <span className="font-medium text-foreground">{item.sectionTitle}: </span>
                  )}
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
                {item.sectionId && !hasSuggestion && (
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 text-[10px] px-2"
                      onClick={() => onGoTo(item.sectionId!)}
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

interface DetailItem {
  sectionId?: string;
  sectionTitle?: string;
  description: string;
}

function extractDetailItems(check: ValidationCheck): DetailItem[] {
  const details = check.details;
  if (!details || typeof details !== 'object') {
    return check.message ? [{ description: check.message }] : [];
  }

  const obj = details as Record<string, unknown>;

  if (Array.isArray(obj.found)) {
    return (obj.found as Array<{ sectionId?: string; sectionTitle?: string; match?: string; label?: string }>).map((item) => ({
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      description: item.label
        ? `${item.label}: ${item.match ?? ''}`
        : (item.match ?? ''),
    }));
  }

  if (Array.isArray(obj.issues)) {
    return (obj.issues as Array<{ sectionId?: string; sectionTitle?: string; issue?: string; description?: string }>).map((item) => ({
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      description: item.issue ?? item.description ?? '',
    }));
  }

  if (Array.isArray(obj.matches)) {
    return (obj.matches as Array<{ sectionAId?: string; sectionA?: string; sectionBId?: string; sectionB?: string; textA?: string; textB?: string }>).map((item) => ({
      sectionId: item.sectionAId,
      sectionTitle: item.sectionA,
      description: `Duplicated with "${item.sectionB}": "${item.textA?.slice(0, 60)}..."`,
    }));
  }

  return [{ description: check.message }];
}

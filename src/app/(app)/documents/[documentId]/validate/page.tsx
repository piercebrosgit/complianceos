'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/utils/api-client';
import { ValidationReport } from '@/components/validation/validation-report';
import {
  CheckSelectionSidebar,
  getDefaultChecks,
} from '@/components/validation/check-selection-sidebar';
import { SectionCard } from '@/components/validation/section-card';
import type { ValidationCheck, ValidationResult } from '@/types/generation';
import type { DocumentOrigin } from '@/types/database';

interface SectionData {
  id: string;
  title: string;
  content: string;
  depth: number;
}

interface DocumentData {
  document: {
    id: string;
    title: string;
    origin: DocumentOrigin;
  };
  sections: Array<{
    id: string;
    title: string;
    depth: number;
    order_index: number;
    section_versions: { content: string } | { content: string }[] | null;
  }>;
}

interface ValidateResponse {
  results: Array<{
    sectionId: string;
    sectionTitle: string;
    checks: ValidationCheck[];
  }>;
  documentLevel: ValidationCheck[];
  tokenUsage?: { promptTokens: number; completionTokens: number };
}

export default function ValidatePage() {
  const params = useParams<{ documentId: string }>();
  const router = useRouter();
  const documentId = params.documentId;

  const [loading, setLoading] = useState(true);
  const [docTitle, setDocTitle] = useState('');
  const [origin, setOrigin] = useState<DocumentOrigin>('created');
  const [sections, setSections] = useState<SectionData[]>([]);
  const [selectedChecks, setSelectedChecks] = useState<Set<string>>(new Set());
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<ValidateResponse | null>(null);

  // Fetch document data
  useEffect(() => {
    async function fetchDoc() {
      setLoading(true);
      const { data } = await api.get<DocumentData>(
        `/documents/${documentId}`
      );
      if (data) {
        setDocTitle(data.document.title);
        setOrigin(data.document.origin ?? 'created');
        setSections(
          data.sections.map((s) => {
            // Handle both object and array shapes from Supabase FK join
            const ver = s.section_versions;
            const content = ver
              ? Array.isArray(ver)
                ? ver[0]?.content ?? ''
                : ver.content ?? ''
              : '';
            return {
              id: s.id,
              title: s.title,
              content,
              depth: s.depth,
            };
          })
        );
        setSelectedChecks(getDefaultChecks(data.document.origin ?? 'created'));
      }
      setLoading(false);
    }
    fetchDoc();
  }, [documentId]);

  const handleToggleCheck = useCallback((checkId: string) => {
    setSelectedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(checkId)) {
        next.delete(checkId);
      } else {
        next.add(checkId);
      }
      return next;
    });
  }, []);

  async function handleRunValidation() {
    setIsRunning(true);
    setResults(null);

    const { data, error } = await api.post<ValidateResponse>(
      `/documents/${documentId}/validate`,
      { checks: Array.from(selectedChecks) }
    );

    if (data) {
      setResults(data);
    } else if (error) {
      console.error('Validation failed:', error);
    }
    setIsRunning(false);
  }

  // Build ValidationReport-compatible section results
  const sectionResults = results
    ? sections.map((section) => {
        const sectionResult = results.results.find(
          (r) => r.sectionId === section.id
        );
        const checks = sectionResult?.checks ?? [];
        const hasErrors = checks.some(
          (c) => !c.passed && c.severity === 'error'
        );
        return {
          sectionId: section.id,
          sectionTitle: section.title,
          result: {
            passed: !hasErrors,
            checks,
          } as ValidationResult,
        };
      })
    : [];

  // Build per-section check map for SectionCards
  const sectionCheckMap = new Map<string, ValidationCheck[]>();
  if (results) {
    for (const r of results.results) {
      sectionCheckMap.set(r.sectionId, r.checks);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/documents/${documentId}`)}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <div className="flex items-center gap-2 flex-1">
          <ShieldCheck className="h-5 w-5 text-blue-600" />
          <h1 className="text-lg font-semibold">{docTitle}</h1>
          <span className="text-sm text-muted-foreground">— Validation</span>
        </div>
        <Button
          onClick={handleRunValidation}
          disabled={isRunning || selectedChecks.size === 0}
        >
          {isRunning ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            'Run Selected'
          )}
        </Button>
      </div>

      {/* Main content + sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Main scrollable area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Validation report (summary) */}
          {results && sectionResults.length > 0 && (
            <ValidationReport sectionResults={sectionResults} />
          )}

          {/* Document-level checks */}
          {results && results.documentLevel.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Document-Level Results
              </h2>
              {results.documentLevel.map((check) => (
                <DocumentLevelCheckCard key={check.name} check={check} />
              ))}
            </div>
          )}

          {/* Per-section cards */}
          {sections.map((section) => (
            <SectionCard
              key={section.id}
              sectionId={section.id}
              title={section.title}
              content={section.content}
              depth={section.depth}
              checks={sectionCheckMap.get(section.id) ?? []}
            />
          ))}

          {/* Token usage */}
          {results?.tokenUsage && (
            <p className="text-xs text-muted-foreground text-right">
              LLM usage: {results.tokenUsage.promptTokens} prompt +{' '}
              {results.tokenUsage.completionTokens} completion tokens
            </p>
          )}
        </div>

        {/* Right sidebar */}
        <CheckSelectionSidebar
          origin={origin}
          selectedChecks={selectedChecks}
          onToggleCheck={handleToggleCheck}
          onRunValidation={handleRunValidation}
          isRunning={isRunning}
        />
      </div>
    </div>
  );
}

function DocumentLevelCheckCard({ check }: { check: ValidationCheck }) {
  const colorClass = !check.passed
    ? check.severity === 'error'
      ? 'border-destructive/30 bg-destructive/5'
      : 'border-yellow-600/30 bg-yellow-50 dark:bg-yellow-950/20'
    : 'border-green-600/30 bg-green-50 dark:bg-green-950/20';

  const details = check.details as Record<string, unknown> | undefined;

  return (
    <div className={`rounded-md border p-3 ${colorClass}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm font-medium capitalize">
          {check.name.replace(/_/g, ' ')}
        </span>
        {check.passed ? (
          <span className="text-xs text-green-600">Passed</span>
        ) : (
          <span
            className={`text-xs ${check.severity === 'error' ? 'text-destructive' : 'text-yellow-600'}`}
          >
            {check.severity}
          </span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{check.message}</p>

      {/* Render detail items */}
      {!check.passed && details && (
        <div className="mt-2 space-y-1">
          <DetailItems details={details} />
        </div>
      )}
    </div>
  );
}

/** Renders the details object from a ValidationCheck into readable items. */
function DetailItems({ details }: { details: Record<string, unknown> }) {
  // Structure check: { issues: Array<{ sectionTitle, issue, severity }> }
  if (Array.isArray(details.issues)) {
    return (
      <ul className="space-y-1 text-xs">
        {(details.issues as Array<{ sectionTitle?: string; issue?: string; description?: string; severity?: string; suggestion?: string }>).map(
          (item, i) => (
            <li key={i} className="flex gap-2 items-start rounded bg-background/50 px-2 py-1">
              <span className={`shrink-0 font-medium ${item.severity === 'error' ? 'text-destructive' : 'text-yellow-600'}`}>
                {item.severity ?? 'warning'}
              </span>
              <span className="text-muted-foreground">
                {item.sectionTitle && <strong>{item.sectionTitle}: </strong>}
                {item.issue || item.description}
                {item.suggestion && (
                  <span className="italic ml-1">— {item.suggestion}</span>
                )}
              </span>
            </li>
          )
        )}
      </ul>
    );
  }

  // Duplication check: { matches: Array<{ sectionA, sectionB, similarity, textA, textB }> }
  if (Array.isArray(details.matches)) {
    return (
      <ul className="space-y-1 text-xs">
        {(details.matches as Array<{ sectionA: string; sectionB: string; similarity: number; textA: string; textB: string }>).map(
          (m, i) => (
            <li key={i} className="rounded bg-background/50 px-2 py-1 text-muted-foreground">
              <strong>{m.sectionA}</strong> &harr; <strong>{m.sectionB}</strong>{' '}
              <span className="text-yellow-600">({Math.round(m.similarity * 100)}% similar)</span>
              <div className="mt-0.5 italic truncate">&ldquo;{m.textA}&rdquo;</div>
            </li>
          )
        )}
      </ul>
    );
  }

  // Incomplete content / negative constraints: { found: Array<{ sectionTitle?, label?, match? } | string> }
  if (Array.isArray(details.found)) {
    return (
      <ul className="space-y-1 text-xs">
        {(details.found as Array<{ sectionTitle?: string; label?: string; match?: string } | string>).map(
          (item, i) => (
            <li key={i} className="rounded bg-background/50 px-2 py-1 text-muted-foreground">
              {typeof item === 'string' ? (
                item
              ) : (
                <>
                  {item.sectionTitle && <strong>{item.sectionTitle}: </strong>}
                  {item.label && <span className="font-medium">{item.label}</span>}
                  {item.match && <span className="italic ml-1">— {item.match}</span>}
                </>
              )}
            </li>
          )
        )}
      </ul>
    );
  }

  return null;
}

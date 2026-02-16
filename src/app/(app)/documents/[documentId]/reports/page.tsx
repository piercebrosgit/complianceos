'use client';

import { use, useState, Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  FileText,
  Loader2,
  XCircle,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import { useEffect } from 'react';
import type { ValidationCheck } from '@/types/generation';

interface ValidationReport {
  id: string;
  name: string | null;
  checks_run: string[];
  document_level: ValidationCheck[] | string;
  per_section: PerSectionResult[] | string;
  error_count: number;
  warning_count: number;
  passed_count: number;
  token_usage: { promptTokens: number; completionTokens: number } | string | null;
  created_at: string;
}

interface PerSectionResult {
  sectionId: string;
  sectionTitle: string;
  checks: ValidationCheck[];
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function parseJsonField<T>(value: T | string): T {
  if (typeof value === 'string') return JSON.parse(value) as T;
  return value;
}

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === 'error') return <XCircle className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />;
  if (severity === 'warning') return <AlertTriangle className="h-3.5 w-3.5 text-yellow-600 shrink-0 mt-0.5" />;
  return <CheckCircle className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" />;
}

function ReportRow({ report }: { report: ValidationReport }) {
  const [expanded, setExpanded] = useState(false);

  const documentLevel = parseJsonField<ValidationCheck[]>(report.document_level);
  const perSection = parseJsonField<PerSectionResult[]>(report.per_section);

  const displayName = report.name || `Report from ${new Date(report.created_at).toLocaleString()}`;

  return (
    <Card className="overflow-hidden">
      <button
        className="flex w-full items-center gap-3 p-4 text-left hover:bg-accent transition-colors"
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}

        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{displayName}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {timeAgo(report.created_at)} &middot; {report.checks_run.length} check{report.checks_run.length !== 1 ? 's' : ''} run
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {report.error_count > 0 && (
            <Badge variant="destructive" className="text-xs">
              {report.error_count} error{report.error_count !== 1 ? 's' : ''}
            </Badge>
          )}
          {report.warning_count > 0 && (
            <Badge variant="outline" className="border-yellow-600 text-yellow-600 text-xs">
              {report.warning_count} warning{report.warning_count !== 1 ? 's' : ''}
            </Badge>
          )}
          {report.passed_count > 0 && (
            <Badge variant="outline" className="border-green-600 text-green-600 text-xs">
              {report.passed_count} passed
            </Badge>
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t px-4 py-3 space-y-4">
          {/* Document-level results */}
          {documentLevel.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Document-Level</p>
              {documentLevel.map((check, i) => (
                <div key={i} className="flex items-start gap-1.5 text-xs">
                  <SeverityIcon severity={check.passed ? 'pass' : check.severity} />
                  <div className="flex-1 min-w-0">
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                      {check.name.replace(/_/g, ' ')}
                    </Badge>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {check.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Per-section results */}
          {perSection.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Per Section</p>
              {perSection.map((section) => (
                <ExpandableSection key={section.sectionId} section={section} />
              ))}
            </div>
          )}

          {report.error_count === 0 && report.warning_count === 0 && (
            <div className="text-center py-2">
              <CheckCircle className="h-6 w-6 text-green-600 mx-auto mb-1" />
              <p className="text-xs font-medium">All checks passed</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function ExpandableSection({ section }: { section: PerSectionResult }) {
  const [expanded, setExpanded] = useState(false);
  const failedChecks = section.checks.filter((c) => !c.passed);
  const passedChecks = section.checks.filter((c) => c.passed);

  return (
    <div className="rounded-md border">
      <button
        className="flex w-full items-center gap-2 p-2 text-left text-xs hover:bg-muted/50"
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
        <span className="flex-1 font-medium truncate">{section.sectionTitle}</span>
        {failedChecks.length > 0 && (
          <Badge variant="destructive" className="text-[10px] px-1 py-0 h-4">
            {failedChecks.length}
          </Badge>
        )}
        {passedChecks.length > 0 && (
          <Badge variant="outline" className="border-green-600 text-green-600 text-[10px] px-1 py-0 h-4">
            {passedChecks.length}
          </Badge>
        )}
      </button>

      {expanded && (
        <div className="border-t divide-y">
          {section.checks.map((check, idx) => (
            <div key={idx} className="p-2 flex items-start gap-1.5">
              <SeverityIcon severity={check.passed ? 'pass' : check.severity} />
              <div className="flex-1 min-w-0">
                <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                  {check.name.replace(/_/g, ' ')}
                </Badge>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {check.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportsContent({ documentId }: { documentId: string }) {
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<ValidationReport[]>(`/documents/${documentId}/validation-reports`).then(({ data }) => {
      if (data) setReports(data);
      setLoading(false);
    });
  }, [documentId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/documents/${documentId}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Validation Reports</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Saved validation report history for this document.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-medium">No validation reports yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Run a validation in the editor and save the report to see it here.
          </p>
          <Button variant="outline" asChild className="mt-4">
            <Link href={`/documents/${documentId}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Editor
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {reports.map((report) => (
            <ReportRow key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ReportsPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = use(params);
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}>
      <ReportsContent documentId={documentId} />
    </Suspense>
  );
}

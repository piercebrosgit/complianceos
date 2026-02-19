'use client';

import { cn } from '@/lib/utils';
import { Check, X } from 'lucide-react';
import type { WebsiteScanResults as ScanResultsType } from '@/types/vendor';

const scoreColor = (score: number): string => {
  if (score >= 80) return 'bg-success-subtle-bg text-success-subtle-text';
  if (score >= 60) return 'bg-brand-subtle-bg text-brand-subtle-text';
  if (score >= 40) return 'bg-warning-subtle-bg text-warning-subtle-text';
  return 'bg-destructive/10 text-destructive';
};

const scoreBarColor = (score: number): string => {
  if (score >= 80) return 'bg-success-subtle-text';
  if (score >= 60) return 'bg-brand';
  if (score >= 40) return 'bg-warning-subtle-text';
  return 'bg-destructive';
};

type BooleanKey = 'soc2' | 'iso27001' | 'privacy_policy' | 'security_page' | 'trust_page' | 'incident_response';

const checklistItems: { label: string; key: BooleanKey }[] = [
  { label: 'SOC 2 Mention', key: 'soc2' },
  { label: 'ISO 27001 Mention', key: 'iso27001' },
  { label: 'Privacy Policy', key: 'privacy_policy' },
  { label: 'Security Page', key: 'security_page' },
  { label: 'Trust Page', key: 'trust_page' },
  { label: 'Incident Response', key: 'incident_response' },
];

export function WebsiteScanResults({ results }: { results: ScanResultsType }) {
  const overallScore = results.overall_score ?? 0;

  return (
    <div className="space-y-6 pt-2">
      {/* Overall Score */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Overall Score</span>
          <span className={cn('text-sm font-bold rounded px-2 py-0.5', scoreColor(overallScore))}>
            {overallScore}/100
          </span>
        </div>
        <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all', scoreBarColor(overallScore))}
            style={{ width: `${Math.min(Math.max(overallScore, 0), 100)}%` }}
          />
        </div>
      </div>

      {/* Checklist */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Security Checklist</h3>
        <div className="space-y-1">
          {checklistItems.map((item) => {
            const found = !!results[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm border"
              >
                {found ? (
                  <Check className="h-4 w-4 shrink-0 text-success-subtle-text" />
                ) : (
                  <X className="h-4 w-4 shrink-0 text-destructive" />
                )}
                <span className={cn(found ? '' : 'text-muted-foreground')}>
                  {item.label}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {found ? 'Found' : 'Not found'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Details */}
      {results.details && results.details.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Details</h3>
          <div className="space-y-1">
            {results.details.map((detail, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm border"
              >
                {detail.found ? (
                  <Check className="h-4 w-4 shrink-0 text-success-subtle-text" />
                ) : (
                  <X className="h-4 w-4 shrink-0 text-destructive" />
                )}
                <span className={cn(detail.found ? '' : 'text-muted-foreground')}>
                  {detail.label ?? `Item ${idx + 1}`}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {detail.found ? 'Found' : 'Not found'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

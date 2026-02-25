'use client';

import { useEffect, useState, useCallback } from 'react';
import { Scale, ExternalLink, Loader2, Sparkles, Save, CheckCircle, Rocket, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/utils/api-client';
import { FRAMEWORKS } from '@/components/onboarding/constants';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';
import Link from 'next/link';

interface FrameworksSidebarProps {
  documentId: string;
  documentTitle?: string | null;
  policyDomain?: string | null;
  docType?: string | null;
  onSave?: () => void;
  saveState?: 'idle' | 'saving' | 'saved';
  onActivate?: () => void;
  activateState?: 'idle' | 'activating' | 'activated';
  onAIAssist?: () => void;
}

interface OnboardingProfile {
  frameworks?: string[];
  [key: string]: unknown;
}

const frameworkLabel = (key: string) =>
  FRAMEWORKS.find((f) => f.key === key)?.label ?? key;

const DOC_TYPE_LABELS: Record<string, string> = {
  policy: 'Policy',
  contract: 'Contract',
  questionnaire: 'Questionnaire',
  vendor: 'Vendor Assessment',
  risk: 'Risk Assessment',
  compliance: 'Compliance Report',
  report: 'Report',
  process: 'Process',
  general: 'Document',
};

function docTypeLabel(docType?: string | null, policyDomain?: string | null): string {
  if (docType && DOC_TYPE_LABELS[docType]) return DOC_TYPE_LABELS[docType];
  // Fallback: if policyDomain is set, it's a policy document
  if (policyDomain) return 'Policy';
  return 'Document';
}

export function FrameworksSidebar({
  documentId,
  documentTitle,
  policyDomain,
  docType,
  onSave,
  saveState = 'idle',
  onActivate,
  activateState = 'idle',
  onAIAssist,
}: FrameworksSidebarProps) {
  const [frameworks, setFrameworks] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const label = docTypeLabel(docType, policyDomain);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get<{ onboarding_profile: OnboardingProfile | null }>('/onboarding/profile')
      .then(({ data }) => {
        if (cancelled) return;
        const fws = data?.onboarding_profile?.frameworks ?? [];
        setFrameworks(fws);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/v1/export', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: documentId, format: 'docx' }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        logger.error('Download failed', { source: 'export', documentId, status: res.status });
        toast.error('Download failed', { description: json?.error || `Error ${res.status}` });
        setDownloading(false);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${documentTitle || 'document'}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Downloaded successfully');
    } catch (err) {
      toast.error('Download failed', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setDownloading(false);
    }
  }, [documentId, documentTitle]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-card/80 shrink-0">
        <Scale className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Compliance Frameworks</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Policy domain context */}
        {policyDomain && (
          <div className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Policy Domain:</span>{' '}
            {policyDomain}
          </div>
        )}

        {/* Framework badges */}
        <div>
          <h4 className="text-xs font-medium text-muted-foreground mb-2">
            Org Frameworks
          </h4>
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading...
            </div>
          ) : frameworks.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              No frameworks configured yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {frameworks.map((fw) => (
                <Badge key={fw} variant="secondary" className="text-xs">
                  {frameworkLabel(fw)}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Admin link */}
        <div className="rounded-md border bg-muted/40 p-2.5 text-xs text-muted-foreground space-y-1">
          <p>Frameworks are managed in Org Admin.</p>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-brand hover:underline font-medium"
          >
            Open Org Admin <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {/* AI Assist */}
        {onAIAssist && (
          <div>
            <Button
              variant="default"
              size="sm"
              className="h-8 text-xs gap-1.5 w-full"
              onClick={onAIAssist}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Assist
            </Button>
          </div>
        )}

        {/* Actions: Save, Activate, Download */}
        <div className="space-y-2 pt-2 border-t">
          {onSave && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 w-full"
              disabled={saveState === 'saving'}
              onClick={onSave}
            >
              {saveState === 'saving' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : saveState === 'saved' ? (
                <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saveState === 'saved' ? `${label} Saved` : `Save ${label}`}
            </Button>
          )}
          {onActivate && (
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5 w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={activateState === 'activating'}
              onClick={onActivate}
            >
              {activateState === 'activating' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : activateState === 'activated' ? (
                <CheckCircle className="h-3.5 w-3.5" />
              ) : (
                <Rocket className="h-3.5 w-3.5" />
              )}
              {activateState === 'activated' ? `${label} Activated` : `Activate ${label}`}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs gap-1.5 w-full"
            disabled={downloading}
            onClick={handleDownload}
          >
            {downloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {downloading ? 'Downloading...' : `Download ${label}`}
          </Button>
        </div>
      </div>
    </div>
  );
}

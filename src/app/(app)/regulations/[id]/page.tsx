'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Calendar, Shield, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { api } from '@/lib/utils/api-client';
import type { Regulation, RegulationUpdate, RegulationRequirement } from '@/types/knowledgebase';

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  informational: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
};

export default function RegulationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [regulation, setRegulation] = useState<Regulation & { regulation_updates?: RegulationUpdate[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [suggesting, setSuggesting] = useState<string | null>(null);

  useEffect(() => {
    api.get<Regulation & { regulation_updates?: RegulationUpdate[] }>(`/regulations/${id}`).then(({ data }) => {
      setRegulation(data ?? null);
      setLoading(false);
    });
  }, [id]);

  async function handleSuggestUpdates(updateId: string) {
    setSuggesting(updateId);
    await api.post('/knowledgebase/suggest-updates', { regulation_update_id: updateId });
    setSuggesting(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!regulation) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Regulation not found.</p>
        <Link href="/regulations" className="text-brand hover:underline mt-2 inline-block">
          Back to Regulations
        </Link>
      </div>
    );
  }

  const requirements = (regulation.requirements ?? []) as RegulationRequirement[];
  const updates = regulation.regulation_updates ?? [];

  return (
    <div className="space-y-6">
      <Link
        href="/regulations"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Regulations
      </Link>

      {/* Header */}
      <div>
        <div className="flex items-start gap-3 flex-wrap">
          <h1 className="text-3xl font-bold tracking-tight">{regulation.name}</h1>
          <Badge variant="secondary">{regulation.short_code}</Badge>
          <Badge variant="outline">
            {regulation.jurisdiction_type.charAt(0).toUpperCase() +
              regulation.jurisdiction_type.slice(1)}
          </Badge>
        </div>
        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
          <span>{regulation.jurisdiction}</span>
          {regulation.effective_date && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Effective: {regulation.effective_date}
            </span>
          )}
          {regulation.last_amended_date && (
            <span>Last amended: {regulation.last_amended_date}</span>
          )}
          {regulation.source_authority && (
            <span className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" />
              {regulation.source_authority}
            </span>
          )}
        </div>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {regulation.summary ?? 'No summary available.'}
          </p>
          {regulation.full_text_url && (
            <a
              href={regulation.full_text_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-sm text-brand hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View full text
            </a>
          )}
          {regulation.affected_domains.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {regulation.affected_domains.map((d) => (
                <Badge key={d} variant="outline" className="text-xs">
                  {d.replace(/_/g, ' ')}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Requirements */}
      {requirements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Requirements ({requirements.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple">
              {requirements.map((req) => (
                <AccordionItem key={req.id} value={req.id}>
                  <AccordionTrigger className="text-sm">
                    <div className="flex items-center gap-2">
                      {req.section_ref && (
                        <Badge variant="secondary" className="text-xs font-mono">
                          {req.section_ref}
                        </Badge>
                      )}
                      {req.title}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-sm text-muted-foreground">{req.description}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}

      {/* Updates Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Updates ({updates.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {updates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No updates detected yet.</p>
          ) : (
            <div className="space-y-4">
              {updates.map((u) => (
                <div key={u.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={SEVERITY_COLORS[u.severity] ?? ''}>
                        {u.severity}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {u.update_type}
                      </Badge>
                      <h3 className="font-medium text-sm">{u.title}</h3>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={suggesting === u.id}
                      onClick={() => handleSuggestUpdates(u.id)}
                    >
                      {suggesting === u.id && (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      )}
                      Suggest Policy Updates
                    </Button>
                  </div>
                  {u.summary && (
                    <p className="text-sm text-muted-foreground mt-2">{u.summary}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span>{new Date(u.detected_at).toLocaleDateString()}</span>
                    {u.source_url && (
                      <a
                        href={u.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Source
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

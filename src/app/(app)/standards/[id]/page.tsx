'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';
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
import type { Standard, StandardControl, RegulationUpdate } from '@/types/knowledgebase';

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  informational: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
};

export default function StandardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [standard, setStandard] = useState<Standard & { regulation_updates?: RegulationUpdate[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [suggesting, setSuggesting] = useState<string | null>(null);

  useEffect(() => {
    api.get<Standard & { regulation_updates?: RegulationUpdate[] }>(`/standards/${id}`).then(({ data }) => {
      setStandard(data ?? null);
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

  if (!standard) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Standard not found.</p>
        <Link href="/standards" className="text-brand hover:underline mt-2 inline-block">
          Back to Standards
        </Link>
      </div>
    );
  }

  const controls = (standard.controls ?? []) as StandardControl[];
  const updates = standard.regulation_updates ?? [];

  // Group controls by family
  const families = new Map<string, StandardControl[]>();
  for (const ctrl of controls) {
    const list = families.get(ctrl.family) ?? [];
    list.push(ctrl);
    families.set(ctrl.family, list);
  }

  return (
    <div className="space-y-6">
      <Link
        href="/standards"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Standards
      </Link>

      {/* Header */}
      <div>
        <div className="flex items-start gap-3 flex-wrap">
          <h1 className="text-3xl font-bold tracking-tight">{standard.name}</h1>
          <Badge variant="secondary">{standard.version}</Badge>
        </div>
        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
          <span>{standard.framework}</span>
          {standard.issuing_body && <span>{standard.issuing_body}</span>}
        </div>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {standard.summary ?? 'No summary available.'}
          </p>
          {standard.full_text_url && (
            <a
              href={standard.full_text_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-sm text-brand hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View full text
            </a>
          )}
          {standard.domains.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {standard.domains.map((d) => (
                <Badge key={d} variant="outline" className="text-xs">
                  {d.replace(/_/g, ' ')}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Controls */}
      {controls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Controls ({controls.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple">
              {Array.from(families.entries()).map(([family, ctrls]) => (
                <AccordionItem key={family} value={family}>
                  <AccordionTrigger className="text-sm font-medium">
                    {family} ({ctrls.length})
                  </AccordionTrigger>
                  <AccordionContent>
                    <Accordion type="multiple">
                      {ctrls.map((ctrl) => (
                        <AccordionItem key={ctrl.id} value={ctrl.id}>
                          <AccordionTrigger className="text-sm pl-4">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs font-mono">
                                {ctrl.id}
                              </Badge>
                              {ctrl.title}
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pl-4">
                            <p className="text-sm text-muted-foreground">{ctrl.description}</p>
                            {ctrl.sub_controls && ctrl.sub_controls.length > 0 && (
                              <div className="mt-2 space-y-2 pl-4 border-l-2">
                                {ctrl.sub_controls.map((sc) => (
                                  <div key={sc.id}>
                                    <span className="text-xs font-mono text-muted-foreground">
                                      {sc.id}
                                    </span>{' '}
                                    <span className="text-sm">{sc.title}</span>
                                    <p className="text-xs text-muted-foreground">{sc.description}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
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

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { RefreshCw, ExternalLink, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import type { UpdateType, UpdateSeverity } from '@/types/knowledgebase';

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  informational: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
};

interface UpdateWithJoins {
  id: string;
  regulation_id: string | null;
  standard_id: string | null;
  update_type: UpdateType;
  title: string;
  summary: string | null;
  source_url: string | null;
  severity: UpdateSeverity;
  detected_at: string;
  detected_by: string | null;
  created_at: string;
  regulations?: { id: string; name: string; short_code: string } | null;
  standards?: { id: string; name: string; short_code: string } | null;
}

interface PaginatedResponse {
  data: UpdateWithJoins[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function KnowledgebaseUpdatesPage() {
  const [updates, setUpdates] = useState<UpdateWithJoins[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [suggesting, setSuggesting] = useState<string | null>(null);

  function loadPage(page: number) {
    setLoading(true);
    api.get<PaginatedResponse>(`/knowledgebase/updates?page=${page}&limit=20`).then((res) => {
      // The response is the whole object; api.get returns { data } wrapping
      const body = res.data as unknown as PaginatedResponse;
      if (body) {
        setUpdates(body.data ?? []);
        setPagination({
          page: body.pagination?.page ?? page,
          totalPages: body.pagination?.totalPages ?? 1,
          total: body.pagination?.total ?? 0,
        });
      }
      setLoading(false);
    });
  }

  useEffect(() => {
    loadPage(1);
  }, []);

  async function handleSync() {
    setSyncing(true);
    await api.post('/knowledgebase/sync', {});
    setSyncing(false);
  }

  async function handleSuggest(updateId: string) {
    setSuggesting(updateId);
    await api.post('/knowledgebase/suggest-updates', { regulation_update_id: updateId });
    setSuggesting(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Knowledgebase Updates</h1>
          <p className="text-muted-foreground">
            Timeline of detected regulation and standard changes.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={syncing}
          onClick={handleSync}
          className="min-h-[48px]"
        >
          {syncing ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          {syncing ? 'Syncing...' : 'Manual Sync'}
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground py-8 text-center">Loading...</p>
      ) : updates.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">
          No updates detected yet. Run a manual sync to check for changes.
        </p>
      ) : (
        <div className="space-y-4">
          {updates.map((u) => {
            const parent = u.regulations ?? u.standards;
            const parentLink = u.regulations
              ? `/regulations/${u.regulations.id}`
              : u.standards
                ? `/standards/${u.standards.id}`
                : null;

            return (
              <Card key={u.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <Badge className={SEVERITY_COLORS[u.severity] ?? ''}>
                          {u.severity}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {u.update_type}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(u.detected_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-medium text-sm">{u.title}</h3>
                      {u.summary && (
                        <p className="text-sm text-muted-foreground mt-1">{u.summary}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 text-xs">
                        {parent && parentLink && (
                          <Link
                            href={parentLink}
                            className="text-brand hover:underline"
                          >
                            {(parent as { short_code: string }).short_code} &mdash;{' '}
                            {(parent as { name: string }).name}
                          </Link>
                        )}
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
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={suggesting === u.id}
                      onClick={() => handleSuggest(u.id)}
                    >
                      {suggesting === u.id && (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      )}
                      Suggest Updates
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => loadPage(pagination.page - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadPage(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

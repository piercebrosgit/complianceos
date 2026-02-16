'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FileCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api } from '@/lib/utils/api-client';

interface DocumentListItem {
  id: string;
  title: string;
  origin?: 'created' | 'uploaded';
}

interface ValidationReport {
  id: string;
  created_at: string;
  error_count: number;
  warning_count: number;
  passed_count: number;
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

export function ReportsWidget() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    async function fetchDocs() {
      const { data } = await api.get<DocumentListItem[]>('/documents');
      if (data) {
        setDocuments(data);
        if (data.length > 0) setSelectedId(data[0].id);
      }
    }
    fetchDocs();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setReports([]);
      return;
    }
    async function fetchReports() {
      setLoadingReports(true);
      const { data } = await api.get<ValidationReport[]>(
        `/documents/${selectedId}/validation-reports`
      );
      setReports(data?.slice(0, 3) ?? []);
      setLoadingReports(false);
    }
    fetchReports();
  }, [selectedId]);

  function handleViewReports() {
    if (selectedId) {
      router.push(`/documents/${selectedId}/reports`);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <FileCheck className="h-4 w-4 text-brand" />
          Reports
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          View saved validation reports for your documents.
        </p>

        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a document..." />
          </SelectTrigger>
          <SelectContent>
            {documents.map((doc) => (
              <SelectItem key={doc.id} value={doc.id}>
                <span className="flex items-center gap-2">
                  {doc.title}
                  <Badge variant="outline" className="text-[10px] ml-1">
                    {doc.origin === 'uploaded' ? 'Imported' : 'Created'}
                  </Badge>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          className="w-full min-h-[40px]"
          onClick={handleViewReports}
          disabled={!selectedId}
        >
          <FileCheck className="mr-2 h-4 w-4" />
          View Reports
        </Button>

        {/* Recent reports mini-list */}
        <div className="space-y-1.5">
          {loadingReports ? (
            <p className="text-xs text-muted-foreground text-center py-2">Loading...</p>
          ) : reports.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-2">
              No validation reports yet
            </p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-xs border rounded px-2 py-1.5"
              >
                <span className="text-muted-foreground">{timeAgo(r.created_at)}</span>
                <div className="flex items-center gap-1">
                  {r.error_count > 0 && (
                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                      {r.error_count} error{r.error_count !== 1 ? 's' : ''}
                    </Badge>
                  )}
                  {r.warning_count > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-warning-subtle-bg text-warning-subtle-text">
                      {r.warning_count} warn
                    </Badge>
                  )}
                  {r.passed_count > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-success-subtle-bg text-success-subtle-text">
                      {r.passed_count} pass
                    </Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

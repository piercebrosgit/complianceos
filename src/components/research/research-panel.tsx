'use client';

import { useState } from 'react';
import {
  Search,
  ExternalLink,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { api } from '@/lib/utils/api-client';
import type { ResearchResult } from '@/types/generation';

interface ResearchPanelProps {
  documentId: string;
}

export function ResearchPanel({ documentId }: ResearchPanelProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ResearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);

    const { data, error: apiError } = await api.post<{ results: ResearchResult[] }>(
      '/research',
      { query: query.trim(), document_id: documentId }
    );

    if (apiError) {
      setError(apiError);
    } else if (data) {
      setResults(data.results);
    }
    setLoading(false);
  }

  function getReliabilityIcon(score: number) {
    if (score >= 0.8) return <ShieldCheck className="h-4 w-4 text-green-600" />;
    if (score >= 0.5) return <Shield className="h-4 w-4 text-yellow-600" />;
    return <ShieldAlert className="h-4 w-4 text-destructive" />;
  }

  function getReliabilityLabel(score: number) {
    if (score >= 0.8) return 'High';
    if (score >= 0.5) return 'Medium';
    return 'Low';
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          placeholder="Search the web for information..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-[48px]"
        />
        <Button type="submit" disabled={loading} className="min-h-[48px]">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </Button>
      </form>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <ScrollArea className="h-[500px]">
        <div className="space-y-3">
          {results.map((result, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-sm">{result.title}</CardTitle>
                    <CardDescription className="text-xs truncate">
                      {result.domain}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    {getReliabilityIcon(result.reliability)}
                    <Badge variant="outline" className="text-xs">
                      {getReliabilityLabel(result.reliability)}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground line-clamp-3">
                  {result.content}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs">
                    Score: {Math.round(result.score * 100)}%
                  </Badge>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
          {results.length === 0 && !loading && query && (
            <p className="text-center text-sm text-muted-foreground py-8">
              No results yet. Try searching for something.
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

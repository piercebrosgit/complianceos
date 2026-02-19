'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, ExternalLink } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/utils/api-client';
import type { Regulation } from '@/types/knowledgebase';

const JURISDICTION_TABS = [
  { value: 'all', label: 'All' },
  { value: 'federal', label: 'Federal' },
  { value: 'state', label: 'State' },
  { value: 'international', label: 'International' },
  { value: 'industry', label: 'Industry' },
] as const;

export default function RegulationsPage() {
  const [regulations, setRegulations] = useState<Regulation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');

  useEffect(() => {
    setLoading(true);
    const params = tab !== 'all' ? `?jurisdiction_type=${tab}` : '';
    api.get<Regulation[]>(`/regulations${params}`).then(({ data }) => {
      setRegulations(data ?? []);
      setLoading(false);
    });
  }, [tab]);

  const filtered = search
    ? regulations.filter(
        (r) =>
          r.name.toLowerCase().includes(search.toLowerCase()) ||
          r.short_code.toLowerCase().includes(search.toLowerCase()) ||
          (r.summary ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : regulations;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Regulations</h1>
        <p className="text-muted-foreground">
          Browse the regulation knowledgebase.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search regulations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 min-h-[48px]"
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {JURISDICTION_TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {JURISDICTION_TABS.map((t) => (
          <TabsContent key={t.value} value={t.value}>
            {loading ? (
              <p className="text-muted-foreground py-8 text-center">Loading...</p>
            ) : filtered.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center">
                No regulations found.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((reg) => (
                  <Link key={reg.id} href={`/regulations/${reg.id}`}>
                    <Card className="h-full hover:border-brand transition-colors cursor-pointer">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base leading-tight">
                            {reg.name}
                          </CardTitle>
                          <Badge variant="secondary" className="shrink-0 text-xs">
                            {reg.short_code}
                          </Badge>
                        </div>
                        <CardDescription className="text-xs">
                          {reg.jurisdiction} &middot;{' '}
                          {reg.jurisdiction_type.charAt(0).toUpperCase() +
                            reg.jurisdiction_type.slice(1)}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {reg.summary ?? 'No summary available.'}
                        </p>
                        {reg.full_text_url && (
                          <div className="mt-2 flex items-center gap-1 text-xs text-brand">
                            <ExternalLink className="h-3 w-3" />
                            <span>Full text</span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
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
import type { Standard, StandardControl } from '@/types/knowledgebase';

const JURISDICTION_TABS = [
  { value: 'all', label: 'All' },
  { value: 'federal', label: 'Federal' },
  { value: 'state', label: 'State' },
  { value: 'international', label: 'International' },
  { value: 'industry', label: 'Industry' },
] as const;

type TopTab = 'regulations' | 'standards';

export default function RegulationsPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'standards' ? 'standards' : 'regulations';

  const [topTab, setTopTab] = useState<TopTab>(initialTab);

  // Regulations state
  const [regulations, setRegulations] = useState<Regulation[]>([]);
  const [regLoading, setRegLoading] = useState(true);
  const [regSearch, setRegSearch] = useState('');
  const [jurisdictionTab, setJurisdictionTab] = useState('all');

  // Standards state
  const [standards, setStandards] = useState<Standard[]>([]);
  const [stdLoading, setStdLoading] = useState(true);
  const [stdSearch, setStdSearch] = useState('');

  // Load regulations
  useEffect(() => {
    setRegLoading(true);
    const params = jurisdictionTab !== 'all' ? `?jurisdiction_type=${jurisdictionTab}` : '';
    api.get<Regulation[]>(`/regulations${params}`).then(({ data }) => {
      setRegulations(data ?? []);
      setRegLoading(false);
    });
  }, [jurisdictionTab]);

  // Load standards
  useEffect(() => {
    api.get<Standard[]>('/standards').then(({ data }) => {
      setStandards(data ?? []);
      setStdLoading(false);
    });
  }, []);

  const filteredRegs = regSearch
    ? regulations.filter(
        (r) =>
          r.name.toLowerCase().includes(regSearch.toLowerCase()) ||
          r.short_code.toLowerCase().includes(regSearch.toLowerCase()) ||
          (r.summary ?? '').toLowerCase().includes(regSearch.toLowerCase())
      )
    : regulations;

  const filteredStds = stdSearch
    ? standards.filter(
        (s) =>
          s.name.toLowerCase().includes(stdSearch.toLowerCase()) ||
          s.framework.toLowerCase().includes(stdSearch.toLowerCase()) ||
          (s.summary ?? '').toLowerCase().includes(stdSearch.toLowerCase())
      )
    : standards;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Regulations & Standards</h1>
        <p className="text-muted-foreground">
          Browse the regulatory knowledgebase and compliance frameworks.
        </p>
      </div>

      {/* Top-level tabs: Regulations | Standards */}
      <Tabs value={topTab} onValueChange={(v) => setTopTab(v as TopTab)}>
        <TabsList>
          <TabsTrigger value="regulations">Regulations</TabsTrigger>
          <TabsTrigger value="standards">Standards</TabsTrigger>
        </TabsList>

        {/* ── Regulations tab ── */}
        <TabsContent value="regulations" className="space-y-4 mt-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search regulations..."
              value={regSearch}
              onChange={(e) => setRegSearch(e.target.value)}
              className="pl-10 min-h-[48px]"
            />
          </div>

          <Tabs value={jurisdictionTab} onValueChange={setJurisdictionTab}>
            <TabsList>
              {JURISDICTION_TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {JURISDICTION_TABS.map((t) => (
              <TabsContent key={t.value} value={t.value}>
                {regLoading ? (
                  <p className="text-muted-foreground py-8 text-center">Loading...</p>
                ) : filteredRegs.length === 0 ? (
                  <p className="text-muted-foreground py-8 text-center">
                    No regulations found.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredRegs.map((reg) => (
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
        </TabsContent>

        {/* ── Standards tab ── */}
        <TabsContent value="standards" className="space-y-4 mt-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search standards..."
              value={stdSearch}
              onChange={(e) => setStdSearch(e.target.value)}
              className="pl-10 min-h-[48px]"
            />
          </div>

          {stdLoading ? (
            <p className="text-muted-foreground py-8 text-center">Loading...</p>
          ) : filteredStds.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">No standards found.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStds.map((std) => {
                const controls = (std.controls ?? []) as StandardControl[];
                return (
                  <Link key={std.id} href={`/standards/${std.id}`}>
                    <Card className="h-full hover:border-brand transition-colors cursor-pointer">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base leading-tight">{std.name}</CardTitle>
                          <Badge variant="secondary" className="shrink-0 text-xs">
                            {std.version}
                          </Badge>
                        </div>
                        <CardDescription className="text-xs">
                          {std.issuing_body ?? std.framework}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {std.summary ?? 'No summary available.'}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {controls.length} control{controls.length !== 1 ? 's' : ''}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {std.domains.slice(0, 3).map((d) => (
                              <Badge key={d} variant="outline" className="text-xs">
                                {d.replace(/_/g, ' ')}
                              </Badge>
                            ))}
                            {std.domains.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{std.domains.length - 3}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

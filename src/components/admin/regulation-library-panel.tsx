'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Download, RefreshCw, Scale, ChevronDown, ChevronRight } from 'lucide-react';

interface Regulation {
  id: string;
  name: string;
  full_name: string;
  jurisdiction: string;
  reg_type: string;
  description: string;
  effective_date: string;
  last_amended: string | null;
  source_url: string;
  status: string;
  topics: string[];
  requirements_json: { articles: { id: string; title: string; summary: string; topics: string[] }[] };
  change_log: { date: string; summary: string }[];
  imported_at: string | null;
  seed_version: string | null;
}

const JURISDICTION_OPTIONS = [
  { value: '', label: 'All Jurisdictions' },
  { value: 'International', label: 'International' },
  { value: 'US-Federal', label: 'US Federal' },
  { value: 'EU', label: 'EU' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'Canada', label: 'Canada' },
];

const REG_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'regulation', label: 'Regulation' },
  { value: 'standard', label: 'Standard' },
  { value: 'framework', label: 'Framework' },
];

export function RegulationLibraryPanel() {
  const [regulations, setRegulations] = useState<Regulation[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [normalizing, setNormalizing] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; updated: number; errors: { name: string; error: string }[] } | null>(null);
  const [jurisdictionFilter, setJurisdictionFilter] = useState('');
  const [regTypeFilter, setRegTypeFilter] = useState('');
  const [expandedRegId, setExpandedRegId] = useState<string | null>(null);

  useEffect(() => {
    fetchRegulations();
  }, []);

  useEffect(() => {
    fetchRegulations();
  }, [jurisdictionFilter, regTypeFilter]);

  async function fetchRegulations() {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (jurisdictionFilter) params.set('jurisdiction', jurisdictionFilter);
      if (regTypeFilter) params.set('reg_type', regTypeFilter);
      const qs = params.toString();
      const res = await fetch(`/api/v1/admin/regulations${qs ? `?${qs}` : ''}`);
      if (res.ok) {
        const json = await res.json();
        setRegulations(json.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch regulations:', err);
    } finally {
      setLoading(false);
    }
  }

  async function importSeedData() {
    setImporting(true);
    setImportResult(null);
    try {
      const res = await fetch('/api/v1/admin/regulations/import', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        setImportResult(json.data);
        fetchRegulations();
      } else {
        setImportResult({ imported: 0, updated: 0, errors: [{ name: 'Import', error: json.error || 'Failed' }] });
      }
    } catch (err) {
      setImportResult({ imported: 0, updated: 0, errors: [{ name: 'Import', error: err instanceof Error ? err.message : 'Failed' }] });
    } finally {
      setImporting(false);
    }
  }

  async function normalizeAll() {
    setNormalizing(true);
    try {
      const res = await fetch('/api/v1/admin/regulations/normalize', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        fetchRegulations();
      }
    } catch (err) {
      console.error('Failed to normalize:', err);
    } finally {
      setNormalizing(false);
    }
  }

  function getTypeColor(type: string): 'destructive' | 'secondary' | 'outline' {
    if (type === 'regulation') return 'destructive';
    if (type === 'standard') return 'secondary';
    return 'outline';
  }

  if (loading && regulations.length === 0) {
    return <div className="text-center py-8 text-muted-foreground">Loading regulations...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Regulatory Reference Library</h3>
          <p className="text-sm text-muted-foreground">
            {regulations.length} regulation{regulations.length !== 1 ? 's' : ''} loaded. Used for policy gap analysis and compliance mapping.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={importSeedData} disabled={importing}>
            <Download className="h-4 w-4 mr-2" />
            {importing ? 'Importing...' : 'Import Seed Data'}
          </Button>
          <Button variant="outline" onClick={normalizeAll} disabled={normalizing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${normalizing ? 'animate-spin' : ''}`} />
            {normalizing ? 'Normalizing...' : 'Normalize'}
          </Button>
        </div>
      </div>

      {importResult && (
        <div className={`p-3 rounded text-sm border ${
          importResult.errors.length > 0
            ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-700 dark:text-yellow-400'
            : 'bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-400'
        }`}>
          {importResult.imported} new imported, {importResult.updated} updated
          {importResult.errors.length > 0 && (
            <span className="ml-2 text-destructive">
              ({importResult.errors.length} error{importResult.errors.length !== 1 ? 's' : ''}: {importResult.errors.map(e => `${e.name}: ${e.error}`).join(', ')})
            </span>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3">
        <select
          value={jurisdictionFilter}
          onChange={(e) => setJurisdictionFilter(e.target.value)}
          className="px-3 py-2 border border-input rounded-md text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {JURISDICTION_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select
          value={regTypeFilter}
          onChange={(e) => setRegTypeFilter(e.target.value)}
          className="px-3 py-2 border border-input rounded-md text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {REG_TYPE_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {regulations.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Scale className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">No regulations found.</p>
            <p className="text-sm text-muted-foreground">Click &quot;Import Seed Data&quot; to load ~30 major regulations, standards, and frameworks.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {regulations.map(reg => {
            const isExpanded = expandedRegId === reg.id;
            const articles = reg.requirements_json?.articles || [];

            return (
              <Card key={reg.id} className="overflow-hidden">
                <button
                  onClick={() => setExpandedRegId(isExpanded ? null : reg.id)}
                  className="w-full text-left p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                        <h4 className="font-medium">{reg.name}</h4>
                        <Badge variant={getTypeColor(reg.reg_type)}>{reg.reg_type}</Badge>
                        <Badge variant="outline">{reg.jurisdiction}</Badge>
                        {reg.status !== 'active' && (
                          <Badge variant="secondary">{reg.status}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{reg.full_name}</p>
                    </div>
                    <div className="flex items-center gap-3 ml-4 shrink-0">
                      <div className="text-right text-xs text-muted-foreground">
                        <div>Effective: {reg.effective_date}</div>
                        <div>{articles.length} article{articles.length !== 1 ? 's' : ''}</div>
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t p-4 space-y-4">
                    <p className="text-sm text-muted-foreground">{reg.description}</p>

                    {reg.source_url && (
                      <div className="text-xs">
                        <span className="text-muted-foreground">Source: </span>
                        <a href={reg.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                          {reg.source_url}
                        </a>
                      </div>
                    )}

                    {reg.topics && reg.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {reg.topics.map(topic => (
                          <Badge key={topic} variant="outline" className="text-xs">{topic.replace(/_/g, ' ')}</Badge>
                        ))}
                      </div>
                    )}

                    {articles.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold mb-2">Articles / Requirements</h4>
                        <div className="overflow-x-auto">
                          <table className="min-w-full text-xs">
                            <thead>
                              <tr className="border-b">
                                <th className="py-1.5 pr-3 text-left font-semibold w-20">ID</th>
                                <th className="py-1.5 pr-3 text-left font-semibold w-48">Title</th>
                                <th className="py-1.5 pr-3 text-left font-semibold">Summary</th>
                              </tr>
                            </thead>
                            <tbody>
                              {articles.map(article => (
                                <tr key={article.id} className="border-b last:border-b-0">
                                  <td className="py-1.5 pr-3 font-mono text-muted-foreground">{article.id}</td>
                                  <td className="py-1.5 pr-3 font-medium">{article.title}</td>
                                  <td className="py-1.5 pr-3 text-muted-foreground">{article.summary}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {reg.imported_at && (
                      <div className="text-[10px] text-muted-foreground pt-2 border-t">
                        Imported: {new Date(reg.imported_at).toLocaleString()} | Seed version: {reg.seed_version}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

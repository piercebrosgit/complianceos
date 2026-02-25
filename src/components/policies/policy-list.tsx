'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Search, Plus, ArrowUpDown } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/utils/api-client';
import { usePolicyStore } from '@/lib/stores/policy-store';
import type { Policy, PolicyStatus } from '@/types/policy';

const STATUS_VARIANT: Record<PolicyStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  in_review: 'bg-brand-subtle-bg text-brand-subtle-text',
  approved: 'bg-success-subtle-bg text-success-subtle-text',
  published: 'bg-success-subtle-bg text-success-subtle-text',
  needs_update: 'bg-warning-subtle-bg text-warning-subtle-text',
  retired: 'bg-muted text-muted-foreground',
};

export function PolicyList() {
  const { policies, setPolicies, isLoading, setLoading } = usePolicyStore();
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<'title' | 'status' | 'updated_at'>('updated_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    setLoading(true);
    api.get<Policy[]>('/policies').then(({ data }) => {
      setPolicies(data ?? []);
      setLoading(false);
    });
  }, [setPolicies, setLoading]);

  const filtered = policies
    .filter((p) =>
      !search || p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.domain.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'title') return a.title.localeCompare(b.title) * dir;
      if (sortField === 'status') return a.status.localeCompare(b.status) * dir;
      return ((a.updated_at ?? '') > (b.updated_at ?? '') ? 1 : -1) * dir;
    });

  function toggleSort(field: typeof sortField) {
    if (sortField === field) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  }

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading policies...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search policies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Link href="/documents?create=true">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Policy
          </Button>
        </Link>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button onClick={() => toggleSort('title')} className="flex items-center gap-1">
                  Title <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>
                <button onClick={() => toggleSort('status')} className="flex items-center gap-1">
                  Status <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Frameworks</TableHead>
              <TableHead>
                <button onClick={() => toggleSort('updated_at')} className="flex items-center gap-1">
                  Updated <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  {search ? 'No policies match your search.' : 'No policies yet. Create your first policy.'}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((policy) => (
                <TableRow key={policy.id}>
                  <TableCell>
                    <Link href={`/policies/${policy.id}`} className="font-medium hover:underline">
                      {policy.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{policy.department?.name ?? '—'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{policy.domain}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={STATUS_VARIANT[policy.status]} variant="secondary">
                      {policy.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{policy.owner?.display_name ?? '—'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {policy.compliance_frameworks.slice(0, 2).map((f) => (
                        <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
                      ))}
                      {policy.compliance_frameworks.length > 2 && (
                        <Badge variant="outline" className="text-xs">+{policy.compliance_frameworks.length - 2}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(policy.updated_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Shield, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api } from '@/lib/utils/api-client';
import type { TrustedSource } from '@/types/database';

export function TrustedSourcesConfig() {
  const [sources, setSources] = useState<TrustedSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('general');

  useEffect(() => {
    loadSources();
  }, []);

  async function loadSources() {
    const { data } = await api.get<TrustedSource[]>('/sources?type=trusted');
    if (data) setSources(data);
    setLoading(false);
  }

  async function addSource() {
    if (!newDomain.trim() || !newName.trim()) return;

    const { data, error } = await api.post<TrustedSource>('/sources', {
      type: 'trusted',
      domain: newDomain.trim(),
      name: newName.trim(),
      category: newCategory,
      reliability_score: 0.7,
    });

    if (!error && data) {
      setSources([...sources, data]);
      setNewDomain('');
      setNewName('');
    }
  }

  async function removeSource(id: string) {
    const { error } = await api.delete(`/sources`, { id, type: 'trusted' });
    if (!error) {
      setSources(sources.filter((s) => s.id !== id));
    }
  }

  const categories = ['government', 'academic', 'news', 'industry', 'general'];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          placeholder="domain.com"
          value={newDomain}
          onChange={(e) => setNewDomain(e.target.value)}
          className="min-h-[48px]"
        />
        <Input
          placeholder="Source name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="min-h-[48px]"
        />
        <Select value={newCategory} onValueChange={setNewCategory}>
          <SelectTrigger className="min-h-[48px] w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={addSource} className="min-h-[48px]">
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Domain</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Reliability</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                Loading...
              </TableCell>
            </TableRow>
          ) : sources.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No trusted sources configured
              </TableCell>
            </TableRow>
          ) : (
            sources.map((source) => (
              <TableRow key={source.id}>
                <TableCell className="font-mono text-sm">{source.domain}</TableCell>
                <TableCell>{source.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{source.category}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    {source.reliability_score >= 0.8 ? (
                      <ShieldCheck className="h-4 w-4 text-green-600" />
                    ) : (
                      <Shield className="h-4 w-4 text-yellow-600" />
                    )}
                    <span className="text-sm">
                      {Math.round(source.reliability_score * 100)}%
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={source.is_system ? 'outline' : 'secondary'}>
                    {source.is_system ? 'System' : 'Custom'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {!source.is_system && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSource(source.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

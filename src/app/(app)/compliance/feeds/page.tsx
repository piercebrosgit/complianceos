'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Rss, RefreshCw, Plus, ExternalLink, Clock, AlertTriangle } from 'lucide-react';

interface FeedSource {
  id: string;
  name: string;
  url: string;
  feed_type: string;
  regulatory_body: string | null;
  jurisdiction: string | null;
  topics: string[] | null;
  is_active: boolean;
  last_fetched_at: string | null;
  last_error: string | null;
}

interface FeedItem {
  id: string;
  title: string;
  link: string | null;
  published_at: string | null;
  summary: string | null;
  classification: string;
  is_regulatory_change: boolean;
}

export default function FeedsPage() {
  const [sources, setSources] = useState<FeedSource[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newFeed, setNewFeed] = useState({ name: '', url: '', regulatory_body: '', jurisdiction: '' });

  useEffect(() => {
    fetchSources();
    fetchItems();
  }, []);

  async function fetchSources() {
    try {
      const res = await fetch('/api/v1/compliance/feeds');
      if (res.ok) {
        const data = await res.json();
        setSources(data.sources || []);
      }
    } catch (err) {
      console.error('Failed to fetch feeds:', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchItems() {
    try {
      const res = await fetch('/api/v1/compliance/feeds/items');
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } catch (err) {
      console.error('Failed to fetch items:', err);
    }
  }

  async function processFeeds() {
    setProcessing(true);
    try {
      const res = await fetch('/api/v1/compliance/feeds/process', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Processed ${data.total_new} new items, found ${data.total_changes} regulatory changes`);
        fetchSources();
        fetchItems();
      } else {
        toast.error(data.error || 'Failed to process feeds');
      }
    } catch (err) {
      toast.error('Failed to process feeds');
    } finally {
      setProcessing(false);
    }
  }

  async function seedFeeds() {
    setSeeding(true);
    try {
      const res = await fetch('/api/v1/compliance/feeds/seed', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Seeded ${data.inserted} feed sources`);
        fetchSources();
      } else {
        toast.error(data.error || 'Failed to seed feeds');
      }
    } catch (err) {
      toast.error('Failed to seed feeds');
    } finally {
      setSeeding(false);
    }
  }

  async function addFeed() {
    try {
      const res = await fetch('/api/v1/compliance/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFeed),
      });
      if (res.ok) {
        toast.success('Feed source added');
        setNewFeed({ name: '', url: '', regulatory_body: '', jurisdiction: '' });
        setShowAdd(false);
        fetchSources();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to add feed');
      }
    } catch (err) {
      toast.error('Failed to add feed');
    }
  }

  function getClassificationBadge(classification: string, isChange: boolean) {
    if (isChange) return <Badge variant="destructive">Regulatory Change</Badge>;
    if (classification === 'guidance') return <Badge variant="secondary">Guidance</Badge>;
    if (classification === 'commentary') return <Badge variant="outline">Commentary</Badge>;
    return <Badge variant="outline">Unclassified</Badge>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Regulatory Feeds</h1>
          <p className="text-muted-foreground">Monitor regulatory changes from official sources.</p>
        </div>
        <div className="flex gap-2">
          {sources.length === 0 && (
            <Button variant="outline" onClick={seedFeeds} disabled={seeding}>
              {seeding ? 'Seeding...' : 'Seed Default Feeds'}
            </Button>
          )}
          <Button variant="outline" onClick={() => setShowAdd(!showAdd)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Source
          </Button>
          <Button onClick={processFeeds} disabled={processing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${processing ? 'animate-spin' : ''}`} />
            {processing ? 'Processing...' : 'Process Feeds'}
          </Button>
        </div>
      </div>

      {/* Add Feed Form */}
      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Add Feed Source</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <div>
                <Label htmlFor="feed-name">Name</Label>
                <Input id="feed-name" value={newFeed.name} onChange={(e) => setNewFeed({ ...newFeed, name: e.target.value })} placeholder="NIST Cybersecurity News" />
              </div>
              <div>
                <Label htmlFor="feed-url">URL</Label>
                <Input id="feed-url" value={newFeed.url} onChange={(e) => setNewFeed({ ...newFeed, url: e.target.value })} placeholder="https://example.com/rss.xml" />
              </div>
              <div>
                <Label htmlFor="feed-body">Regulatory Body</Label>
                <Input id="feed-body" value={newFeed.regulatory_body} onChange={(e) => setNewFeed({ ...newFeed, regulatory_body: e.target.value })} placeholder="NIST" />
              </div>
              <div>
                <Label htmlFor="feed-jurisdiction">Jurisdiction</Label>
                <Input id="feed-jurisdiction" value={newFeed.jurisdiction} onChange={(e) => setNewFeed({ ...newFeed, jurisdiction: e.target.value })} placeholder="US-Federal" />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={addFeed}>Add Feed</Button>
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feed Sources */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rss className="h-5 w-5" />
            Feed Sources ({sources.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sources.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No feed sources configured. Click "Seed Default Feeds" to add standard regulatory sources.</p>
          ) : (
            <div className="space-y-3">
              {sources.map((source) => (
                <div key={source.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <div className={`h-2 w-2 rounded-full ${source.is_active ? 'bg-green-500' : 'bg-gray-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{source.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{source.url}</p>
                  </div>
                  {source.regulatory_body && <Badge variant="outline">{source.regulatory_body}</Badge>}
                  {source.jurisdiction && <Badge variant="secondary">{source.jurisdiction}</Badge>}
                  {source.last_fetched_at && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(source.last_fetched_at).toLocaleDateString()}
                    </span>
                  )}
                  {source.last_error && (
                    <span title={source.last_error}>
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Feed Items */}
      {items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Items ({items.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {items.slice(0, 20).map((item) => (
                <div key={item.id} className="flex items-start gap-3 rounded-lg border p-3">
                  {getClassificationBadge(item.classification, item.is_regulatory_change)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.title}</p>
                    {item.summary && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.summary}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {item.published_at ? new Date(item.published_at).toLocaleDateString() : 'Unknown date'}
                    </p>
                  </div>
                  {item.link && (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ExternalLink } from 'lucide-react';
import type { Vendor } from '@/types/vendor';

const criticalityColors: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning-subtle-bg text-warning-subtle-text',
  medium: 'bg-brand-subtle-bg text-brand-subtle-text',
  low: 'bg-success-subtle-bg text-success-subtle-text',
};

function formatRelativeDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    // future
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 30) return `In ${diffDays} days`;
    const months = Math.floor(diffDays / 30);
    return `In ${months} month${months > 1 ? 's' : ''}`;
  }
  // past
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return `${months} month${months > 1 ? 's' : ''} ago`;
}

function truncateUrl(url: string, maxLen = 30): string {
  try {
    const parsed = new URL(url);
    const display = parsed.hostname + parsed.pathname;
    return display.length > maxLen ? display.slice(0, maxLen) + '...' : display;
  } catch {
    return url.length > maxLen ? url.slice(0, maxLen) + '...' : url;
  }
}

export function VendorCard({ vendor }: { vendor: Vendor }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/vendors/${vendor.id}`}
            className="hover:underline"
          >
            <CardTitle className="text-base font-semibold leading-tight">
              {vendor.name}
            </CardTitle>
          </Link>
          <Badge
            className={cn(
              'shrink-0 text-xs',
              criticalityColors[vendor.criticality] ?? 'bg-muted text-muted-foreground'
            )}
          >
            {vendor.criticality}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="text-xs font-normal">
            {vendor.category?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? 'Uncategorized'}
          </Badge>
          <span className="text-muted-foreground capitalize">{vendor.status?.replace(/_/g, ' ') ?? 'Active'}</span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>Last assessed</span>
          <span>{formatRelativeDate(vendor.last_assessed_at)}</span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>Next assessment</span>
          <span>{formatRelativeDate(vendor.next_assessment_due)}</span>
        </div>

        {vendor.website_url && (
          <div className="flex items-center gap-1 text-muted-foreground pt-1">
            <ExternalLink className="h-3 w-3 shrink-0" />
            <a
              href={vendor.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline truncate"
            >
              {truncateUrl(vendor.website_url)}
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

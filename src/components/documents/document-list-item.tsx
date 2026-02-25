"use client";

import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Shared grid template — keep in sync with the table header in documents/page.tsx */
export const DOC_TABLE_GRID =
  "grid-cols-[40px_1fr_90px_120px_100px_48px_72px_40px]";

const typeLabels: Record<string, string> = {
  policy: "Policy",
  document: "Document",
  report: "Report",
  contract: "Contract",
  procedure: "Procedure",
  standard: "Standard",
  guideline: "Guideline",
  custom: "Custom",
};

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const statusConfig: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300",
  },
  generating: {
    label: "Generating",
    className:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300",
  },
  review: {
    label: "In Review",
    className:
      "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300",
  },
  complete: {
    label: "Complete",
    className:
      "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300",
  },
  active: {
    label: "Active",
    className:
      "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
  },
  live: {
    label: "Live",
    className:
      "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
  },
};

export interface DocumentListItemDoc {
  id: string;
  title: string;
  doc_type?: string;
  status?: string;
  origin?: string;
  version?: number;
  created_by_name?: string;
  policy_domain?: string;
  updated_at: string;
  created_at: string;
}

interface DocumentListItemProps {
  doc: DocumentListItemDoc;
  deletingId: string | null;
  onDeleteClick: (e: React.MouseEvent, doc: DocumentListItemDoc) => void;
  selected: boolean;
  onSelectToggle: (id: string) => void;
}

export function DocumentListItem({
  doc,
  deletingId,
  onDeleteClick,
  selected,
  onSelectToggle,
}: DocumentListItemProps) {
  const router = useRouter();

  const docType = doc.doc_type || (doc.policy_domain ? "policy" : "document");
  const status = doc.status || "draft";
  const statusInfo = statusConfig[status] || statusConfig.draft;
  const version = doc.version || 1;
  const createdBy = doc.created_by_name || "Unknown";

  return (
    <div
      className={cn(
        "grid gap-2 items-center px-4 py-3 border-b last:border-b-0 hover:bg-accent/50 transition-colors cursor-pointer group",
        selected && "bg-accent",
        DOC_TABLE_GRID
      )}
      onClick={() => router.push(`/editor?doc=${doc.id}`)}
    >
      {/* Checkbox */}
      <div
        className="flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelectToggle(doc.id)}
          className="h-4 w-4 rounded border-muted-foreground/40 accent-primary cursor-pointer"
        />
      </div>

      {/* Name */}
      <div className="min-w-0">
        <p className="font-medium truncate">{doc.title}</p>
      </div>

      {/* Type */}
      <div className="text-sm text-muted-foreground truncate">
        {typeLabels[docType] || docType}
      </div>

      {/* Uploaded By */}
      <div className="text-sm text-muted-foreground truncate">{createdBy}</div>

      {/* Updated */}
      <div
        className="text-sm text-muted-foreground truncate"
        title={new Date(doc.updated_at).toLocaleString()}
      >
        {formatRelativeTime(doc.updated_at)}
      </div>

      {/* Version */}
      <div className="text-sm text-muted-foreground">v{version}</div>

      {/* Status */}
      <div>
        <Badge
          variant="secondary"
          className={cn("text-xs", statusInfo.className)}
        >
          {statusInfo.label}
        </Badge>
      </div>

      {/* Delete */}
      <div
        className="flex justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
          onClick={(e) => onDeleteClick(e, doc)}
          disabled={deletingId === doc.id}
          title="Delete document"
          aria-label="Delete document"
        >
          {deletingId === doc.id ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    </div>
  );
}

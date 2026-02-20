"use client";

import Link from "next/link";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/types/folder";

const statusColors: Record<string, string> = {
  draft: "bg-warning-subtle-bg text-warning-subtle-text",
  generating: "bg-brand-subtle-bg text-brand-subtle-text",
  review:
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  complete: "bg-success-subtle-bg text-success-subtle-text",
};

const typeLabels: Record<string, string> = {
  business_report: "Business Report",
  prd: "PRD",
  book: "Book",
  legal: "Legal",
  research: "Research",
  custom: "Custom",
};

const sensitivityColors: Record<string, string> = {
  public: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  internal: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  confidential: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
  restricted: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

export interface DocumentListItemDoc {
  id: string;
  title: string;
  status: string;
  doc_type: string;
  origin?: "created" | "uploaded";
  categories?: string[];
  sensitivity?: string;
  reference_id?: string | null;
  folder_id?: string | null;
  updated_at: string;
  created_at: string;
}

interface DocumentListItemProps {
  doc: DocumentListItemDoc;
  deletingId: string | null;
  onDeleteClick: (e: React.MouseEvent, doc: DocumentListItemDoc) => void;
}

export function DocumentListItem({
  doc,
  deletingId,
  onDeleteClick,
}: DocumentListItemProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors group">
      <Link
        href={`/editor?doc=${doc.id}`}
        className="flex items-center gap-4 flex-1 min-w-0"
      >
        <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
        <div className="min-w-0">
          <p className="font-medium">{doc.title}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm text-muted-foreground">
              {typeLabels[doc.doc_type] ?? doc.doc_type} &middot; Updated{" "}
              {new Date(doc.updated_at).toLocaleDateString()}
            </p>
            {doc.reference_id && (
              <span className="text-xs text-muted-foreground font-mono">
                {doc.reference_id}
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="flex items-center gap-2 ml-4 flex-wrap justify-end">
        {/* Category chips */}
        {doc.categories &&
          doc.categories.length > 0 &&
          !doc.categories.every((c) => c === "general") &&
          doc.categories.map((cat) => (
            <Badge
              key={cat}
              variant="outline"
              className="text-xs shrink-0"
            >
              {DOCUMENT_CATEGORY_LABELS[cat as DocumentCategory] ?? cat}
            </Badge>
          ))}
        {/* Sensitivity indicator */}
        {doc.sensitivity && doc.sensitivity !== "internal" && (
          <Badge
            variant="secondary"
            className={cn(
              "text-xs shrink-0",
              sensitivityColors[doc.sensitivity]
            )}
          >
            {doc.sensitivity}
          </Badge>
        )}
        {doc.origin === "uploaded" && (
          <Badge variant="outline" className="text-xs shrink-0 gap-1">
            <Upload className="h-3 w-3" />
            Uploaded
          </Badge>
        )}
        <Badge
          variant="secondary"
          className={cn("text-xs shrink-0", statusColors[doc.status])}
        >
          {doc.status}
        </Badge>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
          onClick={(e) => onDeleteClick(e, doc)}
          disabled={deletingId === doc.id}
          title="Delete document"
          aria-label="Delete document"
        >
          {deletingId === doc.id ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}

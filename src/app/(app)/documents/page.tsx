"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";
import { logger } from "@/lib/utils/logger";
import { ImportDialog } from "@/components/import/import-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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

interface Document {
  id: string;
  title: string;
  status: string;
  doc_type: string;
  origin?: "created" | "uploaded";
  updated_at: string;
  created_at: string;
}

export default function DocumentsPage() {
  const router = useRouter();
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);

  useEffect(() => {
    api.get<Document[]>("/documents").then(({ data }) => {
      if (data) setDocs(data);
      setLoading(false);
    });
  }, []);

  function handleDeleteClick(e: React.MouseEvent, doc: Document) {
    e.preventDefault();
    e.stopPropagation();
    setDeleteTarget(doc);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    setDeleteTarget(null);
    const { error } = await api.delete(`/documents/${deleteTarget.id}`);
    if (error) {
      logger.error("Document delete failed", { source: "documents", documentId: deleteTarget.id, error });
      toast.error(`Failed to delete: ${error}`);
    } else {
      logger.info("Document deleted", { source: "documents", documentId: deleteTarget.id, title: deleteTarget.title });
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.title}" deleted`);
    }
    setDeletingId(null);
  }

  const filtered = docs.filter(
    (d) =>
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.doc_type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground mt-1">
            All your documents in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ImportDialog onImportSuccess={(id) => router.push(`/documents/${id}`)} />
          <Button asChild>
            <Link href="/documents/new/phase-1">
              <Plus className="mr-2 h-4 w-4" />
              New Document
            </Link>
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search documents..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Document list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/40 mb-4" />
          {docs.length === 0 ? (
            <>
              <p className="text-lg font-medium">No documents yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Create your first document to get started.
              </p>
              <Button asChild className="mt-4">
                <Link href="/documents/new/phase-1">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Document
                </Link>
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              No documents match &quot;{search}&quot;
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors group"
            >
              <Link
                href={`/documents/${doc.id}`}
                className="flex items-center gap-4 flex-1 min-w-0"
              >
                <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="font-medium">{doc.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {typeLabels[doc.doc_type] ?? doc.doc_type} &middot; Updated{" "}
                    {new Date(doc.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </Link>
              <div className="flex items-center gap-2 ml-4">
                {doc.origin === "uploaded" && (
                  <Badge
                    variant="outline"
                    className="text-xs shrink-0 gap-1"
                  >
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
                  onClick={(e) => handleDeleteClick(e, doc)}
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
          ))}
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document</AlertDialogTitle>
            <AlertDialogDescription>
              Delete &quot;{deleteTarget?.title}&quot;? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

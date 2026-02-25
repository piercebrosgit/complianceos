"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Plus,
  Search,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";
import { ImportDialog } from "@/components/import/import-dialog";
import {
  DocumentListItem,
  DOC_TABLE_GRID,
  type DocumentListItemDoc,
} from "@/components/documents/document-list-item";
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
import { cn } from "@/lib/utils";
import { CreatePolicyDialog } from "@/components/compliance/create-policy-dialog";

type Document = DocumentListItemDoc;

export default function DocumentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  // Auto-open create dialog when ?create=true is in URL
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setCreateOpen(true);
      // Clean up URL param
      router.replace("/documents", { scroll: false });
    }
  }, [searchParams, router]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(filtered.map((d) => d.id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length) {
      clearSelection();
    } else {
      selectAll();
    }
  }

  async function confirmBulkDelete() {
    setBulkDeleteConfirm(false);
    setBulkDeleting(true);
    const ids = Array.from(selectedIds);
    let deleted = 0;
    for (const id of ids) {
      const { error } = await api.delete(`/documents/${id}`);
      if (!error) deleted++;
    }
    setDocs((prev) => prev.filter((d) => !selectedIds.has(d.id)));
    setSelectedIds(new Set());
    setBulkDeleting(false);
    toast.success(
      `Deleted ${deleted} document${deleted !== 1 ? "s" : ""}`
    );
  }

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
      toast.error(`Failed to delete: ${error}`);
    } else {
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.title}" deleted`);
    }
    setDeletingId(null);
  }

  // Filter by search across name, type, and creator
  const filtered = useMemo(() => {
    if (!search) return docs;
    const q = search.toLowerCase();
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.doc_type || "").toLowerCase().includes(q) ||
        (d.created_by_name || "").toLowerCase().includes(q)
    );
  }, [docs, search]);

  const allSelected =
    filtered.length > 0 && selectedIds.size === filtered.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground mt-1">
            All your documents in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ImportDialog onImportSuccess={(id) => router.push(`/editor?doc=${id}`)} />
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Policy
          </Button>
        </div>
      </div>

      {/* Search + bulk actions */}
      <div className="flex items-center gap-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-muted-foreground">
              {selectedIds.size} selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="h-7 text-xs"
            >
              <X className="mr-1 h-3 w-3" />
              Clear
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="h-7"
              onClick={() => setBulkDeleteConfirm(true)}
              disabled={bulkDeleting}
            >
              {bulkDeleting ? (
                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
              ) : (
                <Trash2 className="mr-1 h-3 w-3" />
              )}
              Delete ({selectedIds.size})
            </Button>
          </div>
        )}
      </div>

      {/* Document table */}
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
              <Button className="mt-4" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Policy
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              No documents match &quot;{search}&quot;
            </p>
          )}
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          {/* Table header */}
          <div
            className={cn(
              "grid gap-2 px-4 py-3 bg-muted/50 border-b text-xs font-medium text-muted-foreground uppercase tracking-wider",
              DOC_TABLE_GRID
            )}
          >
            <div className="flex items-center justify-center">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded border-muted-foreground/40 accent-primary cursor-pointer"
              />
            </div>
            <div>Name</div>
            <div>Type</div>
            <div>Uploaded By</div>
            <div>Updated</div>
            <div>Version</div>
            <div>Status</div>
            <div></div>
          </div>

          {/* Rows */}
          {filtered.map((doc) => (
            <DocumentListItem
              key={doc.id}
              doc={doc}
              deletingId={deletingId}
              onDeleteClick={handleDeleteClick}
              selected={selectedIds.has(doc.id)}
              onSelectToggle={toggleSelect}
            />
          ))}
        </div>
      )}

      {/* Create policy dialog */}
      <CreatePolicyDialog open={createOpen} onOpenChange={setCreateOpen} />

      {/* Single delete dialog */}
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

      {/* Bulk delete dialog */}
      <AlertDialog
        open={bulkDeleteConfirm}
        onOpenChange={(open) => !open && setBulkDeleteConfirm(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} documents
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {selectedIds.size} document
              {selectedIds.size !== 1 ? "s" : ""}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBulkDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete {selectedIds.size} document
              {selectedIds.size !== 1 ? "s" : ""}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

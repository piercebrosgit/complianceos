"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search, Loader2, PanelLeftClose, PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";
import { logger } from "@/lib/utils/logger";
import { ImportDialog } from "@/components/import/import-dialog";
import {
  DocumentListItem,
  type DocumentListItemDoc,
} from "@/components/documents/document-list-item";
import { CategoryTabs } from "@/components/documents/category-tabs";
import { FolderTree } from "@/components/documents/folder-tree";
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

type Document = DocumentListItemDoc;

export default function DocumentsPage() {
  const router = useRouter();
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [showFolders, setShowFolders] = useState(false);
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

  // Category counts for the tab bar
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const doc of docs) {
      for (const cat of doc.categories ?? ["general"]) {
        counts[cat] = (counts[cat] ?? 0) + 1;
      }
    }
    return counts;
  }, [docs]);

  // Filter: search + category + folder (additive)
  const filtered = useMemo(() => {
    let result = docs;

    // Folder filter
    if (selectedFolderId) {
      result = result.filter((d) => d.folder_id === selectedFolderId);
    }

    // Category filter
    if (selectedCategory !== "all") {
      result = result.filter((d) =>
        (d.categories ?? ["general"]).includes(selectedCategory)
      );
    }

    // Search filter (within selected category/folder)
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.doc_type.toLowerCase().includes(q)
      );
    }

    return result;
  }, [docs, search, selectedCategory, selectedFolderId]);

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
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowFolders(!showFolders)}
            title={showFolders ? "Hide folders" : "Show folders"}
            className="h-9 w-9"
          >
            {showFolders ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeft className="h-4 w-4" />
            )}
          </Button>
          <ImportDialog onImportSuccess={(id) => router.push(`/editor?doc=${id}`)} />
          <Button asChild>
            <Link href="/documents/new/phase-1">
              <Plus className="mr-2 h-4 w-4" />
              New Document
            </Link>
          </Button>
        </div>
      </div>

      {/* Category tabs */}
      <CategoryTabs
        selected={selectedCategory}
        onChange={setSelectedCategory}
        counts={categoryCounts}
      />

      <div className="flex gap-6">
        {/* Folder tree panel */}
        {showFolders && (
          <div className="w-56 shrink-0 border rounded-lg p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/60 mb-2 px-2">
              Folders
            </p>
            <FolderTree
              selectedFolderId={selectedFolderId}
              onSelectFolder={setSelectedFolderId}
            />
          </div>
        )}

        {/* Main content */}
        <div className={cn("flex-1 min-w-0 space-y-4")}>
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
                  No documents match{search ? ` "${search}"` : " the selected filters"}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((doc) => (
                <DocumentListItem
                  key={doc.id}
                  doc={doc}
                  deletingId={deletingId}
                  onDeleteClick={handleDeleteClick}
                />
              ))}
            </div>
          )}
        </div>
      </div>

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

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  FileText,
  Plus,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/utils/api-client';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const statusColors: Record<string, string> = {
  draft: 'bg-warning-subtle-bg text-warning-subtle-text',
  generating: 'bg-brand-subtle-bg text-brand-subtle-text',
  review:
    'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  complete: 'bg-success-subtle-bg text-success-subtle-text',
};

const typeLabels: Record<string, string> = {
  business_report: 'Business Report',
  prd: 'PRD',
  book: 'Book',
  legal: 'Legal',
  research: 'Research',
  custom: 'Custom',
};

interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface Document {
  id: string;
  title: string;
  status: string;
  doc_type: string;
  origin?: 'created' | 'uploaded';
  updated_at: string;
  project_id?: string;
}

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);

  useEffect(() => {
    async function load() {
      const [projectsRes, docsRes] = await Promise.all([
        api.get<Project[]>('/projects'),
        api.get<Document[]>('/documents'),
      ]);

      if (projectsRes.data) {
        const found = projectsRes.data.find((p) => p.id === projectId);
        setProject(found ?? null);
      }

      if (docsRes.data) {
        setDocuments(docsRes.data.filter((d) => d.project_id === projectId));
      }

      setLoading(false);
    }
    load();
  }, [projectId]);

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
      logger.error('Project document delete failed', { source: 'project', documentId: deleteTarget.id, error });
      toast.error(`Failed to delete: ${error}`);
    } else {
      logger.info('Project document deleted', { source: 'project', documentId: deleteTarget.id, title: deleteTarget.title });
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      toast.success(`"${deleteTarget.title}" deleted`);
    }
    setDeletingId(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" asChild>
          <Link href="/projects">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Projects
          </Link>
        </Button>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-lg font-medium">Project not found</p>
          <p className="text-sm text-muted-foreground mt-1">
            This project may have been deleted.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/projects">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Projects
          </Link>
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {project.name}
            </h1>
            {project.description && (
              <p className="text-muted-foreground mt-1">
                {project.description}
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              Created {new Date(project.created_at).toLocaleDateString()}
            </p>
          </div>
          <Button asChild>
            <Link href={`/documents/new/phase-1?project=${projectId}`}>
              <Plus className="mr-2 h-4 w-4" />
              New Document
            </Link>
          </Button>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">
          Documents ({documents.length})
        </h2>

        {documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center rounded-lg border">
            <FileText className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="text-lg font-medium">No documents yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Create a document in this project to get started.
            </p>
            <Button asChild className="mt-4">
              <Link href={`/documents/new/phase-1?project=${projectId}`}>
                <Plus className="mr-2 h-4 w-4" />
                Create Document
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="font-medium">{doc.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {typeLabels[doc.doc_type] ?? doc.doc_type} &middot;
                      Updated{' '}
                      {new Date(doc.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {doc.origin === 'uploaded' && (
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
                    className={cn(
                      'text-xs shrink-0',
                      statusColors[doc.status]
                    )}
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
                  >
                    {deletingId === doc.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </Link>
            ))}
          </div>
        )}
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

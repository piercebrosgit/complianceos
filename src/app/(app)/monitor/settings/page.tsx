"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/utils/api-client";
import { toast } from "sonner";
import { POLICY_DOMAINS } from "@/lib/constants/policy-domains";
import type { ChangeSource, ChangeSourceType } from "@/types/change";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  Rss,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SOURCE_TYPE_LABELS: Record<ChangeSourceType, string> = {
  regulatory_feed: "Regulatory Feed",
  news_api: "News API",
  legal_database: "Legal Database",
  internal: "Internal",
  manual: "Manual",
};

const SOURCE_TYPES: { value: ChangeSourceType; label: string }[] = [
  { value: "regulatory_feed", label: "Regulatory Feed" },
  { value: "news_api", label: "News API" },
  { value: "legal_database", label: "Legal Database" },
  { value: "internal", label: "Internal" },
  { value: "manual", label: "Manual" },
];

const SCAN_FREQUENCIES = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "manual", label: "Manual" },
];

// ---------------------------------------------------------------------------
// Form state
// ---------------------------------------------------------------------------

interface SourceFormState {
  name: string;
  source_type: ChangeSourceType;
  domains: string[];
  scan_frequency: "hourly" | "daily" | "weekly" | "manual";
  is_active: boolean;
}

const EMPTY_FORM: SourceFormState = {
  name: "",
  source_type: "regulatory_feed",
  domains: [],
  scan_frequency: "daily",
  is_active: true,
};

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function MonitorSettingsPage() {
  const [sources, setSources] = useState<ChangeSource[]>([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SourceFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<ChangeSource | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Scan-in-progress tracker (sourceId)
  const [scanningIds, setScanningIds] = useState<Set<string>>(new Set());

  // -----------------------------------------------------------------------
  // Data fetching
  // -----------------------------------------------------------------------

  const fetchSources = useCallback(async () => {
    const { data, error } = await api.get<ChangeSource[]>("/monitor/sources");
    if (error) {
      toast.error(error);
      return;
    }
    setSources(data ?? []);
  }, []);

  useEffect(() => {
    fetchSources().finally(() => setLoading(false));
  }, [fetchSources]);

  // -----------------------------------------------------------------------
  // Form helpers
  // -----------------------------------------------------------------------

  function openAddDialog() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEditDialog(source: ChangeSource) {
    setEditingId(source.id);
    setForm({
      name: source.name,
      source_type: source.source_type,
      domains: source.domains ?? [],
      scan_frequency: source.scan_frequency,
      is_active: source.is_active,
    });
    setFormOpen(true);
  }

  function toggleDomain(id: string) {
    setForm((prev) => ({
      ...prev,
      domains: prev.domains.includes(id)
        ? prev.domains.filter((d) => d !== id)
        : [...prev.domains, id],
    }));
  }

  // -----------------------------------------------------------------------
  // Submit (create / update)
  // -----------------------------------------------------------------------

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Source name is required.");
      return;
    }
    setSubmitting(true);

    if (editingId) {
      const { error } = await api.patch(
        `/monitor/sources/${editingId}`,
        form
      );
      setSubmitting(false);
      if (error) {
        toast.error(error);
        return;
      }
      toast.success("Source updated.");
    } else {
      const { error } = await api.post("/monitor/sources", form);
      setSubmitting(false);
      if (error) {
        toast.error(error);
        return;
      }
      toast.success("Source created.");
    }

    setFormOpen(false);
    fetchSources();
  }

  // -----------------------------------------------------------------------
  // Delete
  // -----------------------------------------------------------------------

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await api.delete(`/monitor/sources/${deleteTarget.id}`);
    setDeleting(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success("Source deleted.");
    setDeleteTarget(null);
    fetchSources();
  }

  // -----------------------------------------------------------------------
  // Scan
  // -----------------------------------------------------------------------

  async function handleScan(source: ChangeSource) {
    setScanningIds((prev) => new Set(prev).add(source.id));
    const { error } = await api.post(
      `/monitor/sources/${source.id}/scan`
    );
    setScanningIds((prev) => {
      const next = new Set(prev);
      next.delete(source.id);
      return next;
    });
    if (error) {
      toast.error(error);
      return;
    }
    toast.success(`Scan triggered for "${source.name}".`);
    fetchSources();
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Monitor Settings
          </h1>
          <p className="text-muted-foreground">
            Configure change detection sources.
          </p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Source
        </Button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty state */}
      {!loading && sources.length === 0 && (
        <div className="text-center py-12 text-muted-foreground border rounded-lg space-y-3">
          <Rss className="mx-auto h-10 w-10 opacity-40" />
          <p>No sources configured yet.</p>
          <Button variant="outline" size="sm" onClick={openAddDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Add your first source
          </Button>
        </div>
      )}

      {/* Source cards */}
      {!loading && sources.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((source) => (
            <Card key={source.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="space-y-1 min-w-0">
                  <CardTitle className="text-base truncate">
                    {source.name}
                  </CardTitle>
                  <Badge variant="secondary" className="mt-1">
                    {SOURCE_TYPE_LABELS[source.source_type] ??
                      source.source_type}
                  </Badge>
                </div>
                <Badge
                  variant={source.is_active ? "default" : "outline"}
                  className={
                    source.is_active
                      ? "bg-success-subtle-bg text-success-subtle-text border-0 shrink-0"
                      : "shrink-0"
                  }
                >
                  {source.is_active ? "Active" : "Inactive"}
                </Badge>
              </CardHeader>

              <CardContent className="space-y-3">
                {/* Domains */}
                {source.domains && source.domains.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {source.domains.map((domainId) => {
                      const domain = POLICY_DOMAINS.find(
                        (d) => d.id === domainId
                      );
                      return (
                        <Badge key={domainId} variant="outline" className="text-[10px]">
                          {domain?.label ?? domainId}
                        </Badge>
                      );
                    })}
                  </div>
                )}

                {/* Meta */}
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>
                    Frequency:{" "}
                    <span className="text-foreground capitalize">
                      {source.scan_frequency}
                    </span>
                  </p>
                  <p>
                    Last scanned:{" "}
                    <span className="text-foreground">
                      {source.last_scanned_at
                        ? new Date(source.last_scanned_at).toLocaleString()
                        : "Never"}
                    </span>
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditDialog(source)}
                  >
                    <Pencil className="mr-1 h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleScan(source)}
                    disabled={scanningIds.has(source.id)}
                  >
                    {scanningIds.has(source.id) ? (
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="mr-1 h-3 w-3" />
                    )}
                    Scan Now
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 ml-auto"
                    onClick={() => setDeleteTarget(source)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Add / Edit Dialog                                                  */}
      {/* ----------------------------------------------------------------- */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Source" : "Add Source"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update the source configuration."
                : "Configure a new change detection source."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="source-name">Name</Label>
              <Input
                id="source-name"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. NIST Feed, Reuters Legal"
              />
            </div>

            {/* Source type + Scan frequency */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Source Type</Label>
                <Select
                  value={form.source_type}
                  onValueChange={(v) =>
                    setForm((prev) => ({
                      ...prev,
                      source_type: v as ChangeSourceType,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Scan Frequency</Label>
                <Select
                  value={form.scan_frequency}
                  onValueChange={(v) =>
                    setForm((prev) => ({
                      ...prev,
                      scan_frequency: v as SourceFormState["scan_frequency"],
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCAN_FREQUENCIES.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Domains */}
            <div className="space-y-2">
              <Label>
                Monitored Domains{" "}
                <span className="text-muted-foreground font-normal">
                  ({form.domains.length} selected)
                </span>
              </Label>
              <div className="flex flex-wrap gap-2">
                {POLICY_DOMAINS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDomain(d.id)}
                    className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                      form.domains.includes(d.id)
                        ? "bg-brand text-white border-brand"
                        : "bg-transparent border-border text-muted-foreground hover:border-brand/50"
                    }`}
                    title={d.description}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active switch */}
            <div className="flex items-center justify-between">
              <Label htmlFor="source-active">Active</Label>
              <Switch
                id="source-active"
                checked={form.is_active}
                onCheckedChange={(checked) =>
                  setForm((prev) => ({ ...prev, is_active: checked }))
                }
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingId ? (
                  "Save Changes"
                ) : (
                  "Create Source"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ----------------------------------------------------------------- */}
      {/* Delete Confirmation Dialog                                         */}
      {/* ----------------------------------------------------------------- */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Source</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

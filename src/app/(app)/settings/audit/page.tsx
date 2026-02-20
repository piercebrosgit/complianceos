"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ExternalLink,
} from "lucide-react";
import { api } from "@/lib/utils/api-client";
import { logger } from "@/lib/utils/logger";
import type { AuditLogEntry } from "@/types/policy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* ---------- Constants ---------- */

const RESOURCE_TYPES = [
  { value: "all", label: "All types" },
  { value: "policy", label: "Policy" },
  { value: "document", label: "Document" },
  { value: "section", label: "Section" },
  { value: "review", label: "Review" },
  { value: "change_event", label: "Change Event" },
] as const;

const PAGE_SIZE = 50;

/** Map action keywords to badge styling. */
function actionBadgeClass(action: string): string {
  if (action.includes("created") || action.includes("approved")) {
    return "bg-success-subtle-bg text-success-subtle-text";
  }
  if (action.includes("status_changed") || action.includes("updated")) {
    return "bg-brand-subtle-bg text-brand-subtle-text";
  }
  if (action.includes("deleted") || action.includes("rejected")) {
    return "bg-destructive/10 text-destructive";
  }
  if (action.includes("review")) {
    return "bg-warning-subtle-bg text-warning-subtle-text";
  }
  return "bg-muted text-muted-foreground";
}

/** Build a link to the relevant resource page. */
function resourceLink(
  resourceType: string,
  resourceId: string
): string | null {
  switch (resourceType) {
    case "policy":
      return `/policies/${resourceId}`;
    case "document":
      return `/editor?doc=${resourceId}`;
    default:
      return null;
  }
}

/* ---------- API response type ---------- */

interface AuditApiResponse {
  data: AuditLogEntry[];
  total: number;
}

/* ---------- Component ---------- */

export default function AuditTrailPage() {
  // Filter state
  const [resourceType, setResourceType] = useState("all");
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(0);

  // Data state
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchAudit = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(page * PAGE_SIZE));
    if (resourceType !== "all") params.set("resource_type", resourceType);
    if (actionFilter.trim()) params.set("action", actionFilter.trim());

    const res = await api.get<AuditApiResponse>(
      `/audit?${params.toString()}`
    );

    if (res.error) {
      logger.error("Failed to fetch audit trail", { error: res.error });
      setError(res.error);
      setEntries([]);
      setTotal(0);
    } else if (res.data) {
      // The api-client unwraps { data } from the response, so res.data
      // is the inner object with .data and .total at the same level.
      // However, since the API returns { data: [...], total: N } and the
      // api-client extracts the top-level "data" key, we receive:
      //   res.data = { data: [...], total: N }  -- if server wraps both
      // OR
      //   res.data = [...]  -- if api-client unwrapped to the array
      //
      // The api-client checks for json.data and unwraps it, so we receive
      // the array directly. The "total" field is lost in that unwrap.
      // To handle this, we access the raw shape.
      const payload = res.data as unknown as
        | AuditLogEntry[]
        | { data: AuditLogEntry[]; total: number };

      if (Array.isArray(payload)) {
        setEntries(payload);
        // Without total, estimate from array length
        setTotal(
          payload.length < PAGE_SIZE
            ? page * PAGE_SIZE + payload.length
            : (page + 2) * PAGE_SIZE
        );
      } else {
        setEntries(payload.data ?? []);
        setTotal(payload.total ?? 0);
      }
    }

    setLoading(false);
  }, [page, resourceType, actionFilter]);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  // Reset page when filters change
  function handleResourceTypeChange(value: string) {
    setResourceType(value);
    setPage(0);
  }

  function handleActionSearch() {
    setPage(0);
    fetchAudit();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Audit Trail</h1>
        <p className="text-muted-foreground">
          Track all actions across your organization.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg">
              Events{" "}
              <span className="text-muted-foreground font-normal">
                ({total})
              </span>
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAudit}
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-end gap-4">
            {/* Resource type dropdown */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Resource Type
              </label>
              <Select
                value={resourceType}
                onValueChange={handleResourceTypeChange}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RESOURCE_TYPES.map((rt) => (
                    <SelectItem key={rt.value} value={rt.value}>
                      {rt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Action text filter */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Action
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. policy.created"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleActionSearch()}
                  className="w-[220px]"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleActionSearch}
                >
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Table */}
          {loading && entries.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">
              Loading audit events...
            </p>
          ) : entries.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">
              No audit events match your filters.
            </p>
          ) : (
            <div className="border rounded-md overflow-auto max-h-[600px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[170px]">Timestamp</TableHead>
                    <TableHead className="w-[100px]">User</TableHead>
                    <TableHead className="w-[180px]">Action</TableHead>
                    <TableHead className="w-[120px]">Resource Type</TableHead>
                    <TableHead className="w-[140px]">Resource ID</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => {
                    const link = resourceLink(
                      entry.resource_type,
                      entry.resource_id
                    );
                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {new Date(entry.created_at).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-xs">
                          {entry.user?.display_name ?? entry.user_id.slice(0, 8)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={`text-xs ${actionBadgeClass(entry.action)}`}
                          >
                            {entry.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize text-xs">
                          {entry.resource_type.replace("_", " ")}
                        </TableCell>
                        <TableCell className="text-xs font-mono">
                          {link ? (
                            <Link
                              href={link}
                              className="inline-flex items-center gap-1 text-brand hover:underline"
                            >
                              {entry.resource_id.slice(0, 8)}...
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          ) : (
                            <span title={entry.resource_id}>
                              {entry.resource_id.slice(0, 8)}...
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono max-w-[260px] truncate">
                          {entry.details &&
                          typeof entry.details === "object" &&
                          Object.keys(entry.details).length > 0
                            ? JSON.stringify(entry.details)
                            : "\u2014"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Page {page + 1} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

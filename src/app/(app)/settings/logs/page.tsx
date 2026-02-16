'use client';

import { useState, useEffect, useMemo } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { logger } from '@/lib/utils/logger';
import type { LogLevel, LogEntry } from '@/lib/utils/logger';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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

const LEVEL_COLORS: Record<LogLevel, string> = {
  debug: 'bg-muted text-muted-foreground',
  info: 'bg-brand-subtle-bg text-brand-subtle-text',
  warn: 'bg-warning-subtle-bg text-warning-subtle-text',
  error: 'bg-destructive/10 text-destructive',
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [search, setSearch] = useState('');
  const [levels, setLevels] = useState<Set<LogLevel>>(
    new Set(['debug', 'info', 'warn', 'error'])
  );
  const [clearConfirm, setClearConfirm] = useState(false);

  function refresh() {
    setLogs(logger.getLogs());
  }

  useEffect(() => {
    refresh();
  }, []);

  function toggleLevel(level: LogLevel) {
    setLevels((prev) => {
      const next = new Set(prev);
      if (next.has(level)) {
        next.delete(level);
      } else {
        next.add(level);
      }
      return next;
    });
  }

  function handleClear() {
    logger.clearLogs();
    setLogs([]);
    setClearConfirm(false);
  }

  const filtered = useMemo(() => {
    const lowerSearch = search.toLowerCase();
    return logs
      .filter((e) => levels.has(e.level))
      .filter(
        (e) =>
          !search ||
          e.message.toLowerCase().includes(lowerSearch) ||
          JSON.stringify(e).toLowerCase().includes(lowerSearch)
      )
      .reverse(); // newest first
  }, [logs, levels, search]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Debug Logs</h1>
        <p className="text-muted-foreground">
          Client-side log entries stored in this browser.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg">Log Entries ({filtered.length})</CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={refresh}>
                <RefreshCw className="h-4 w-4 mr-1" />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setClearConfirm(true)}
                disabled={logs.length === 0}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Clear All
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <Input
              placeholder="Search logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <div className="flex items-center gap-3">
              {(['debug', 'info', 'warn', 'error'] as LogLevel[]).map(
                (level) => (
                  <label
                    key={level}
                    className="flex items-center gap-1.5 text-sm cursor-pointer"
                  >
                    <Checkbox
                      checked={levels.has(level)}
                      onCheckedChange={() => toggleLevel(level)}
                    />
                    <span className="capitalize">{level}</span>
                  </label>
                )
              )}
            </div>
          </div>

          {/* Log table */}
          {filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              {logs.length === 0
                ? 'No log entries yet. Logs are captured as you use the app.'
                : 'No logs match your filters.'}
            </p>
          ) : (
            <div className="overflow-auto max-h-[600px] border rounded-md">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card border-b">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium w-[160px]">
                      Timestamp
                    </th>
                    <th className="text-left px-3 py-2 font-medium w-[80px]">
                      Level
                    </th>
                    <th className="text-left px-3 py-2 font-medium">
                      Message
                    </th>
                    <th className="text-left px-3 py-2 font-medium w-[200px]">
                      Data
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((entry, i) => {
                    const { level, message, timestamp, source, ...data } =
                      entry;
                    const hasData = Object.keys(data).length > 0;
                    return (
                      <tr
                        key={`${timestamp}-${i}`}
                        className="border-b last:border-0 hover:bg-muted/50"
                      >
                        <td className="px-3 py-2 text-xs text-muted-foreground font-mono whitespace-nowrap">
                          {new Date(timestamp).toLocaleString()}
                        </td>
                        <td className="px-3 py-2">
                          <Badge
                            variant="secondary"
                            className={`text-xs ${LEVEL_COLORS[level]}`}
                          >
                            {level}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 break-words">
                          {message}
                          {source && (
                            <span className="ml-1 text-xs text-muted-foreground">
                              ({source})
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-xs text-muted-foreground font-mono break-all">
                          {hasData ? JSON.stringify(data) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={clearConfirm} onOpenChange={setClearConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all logs</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all {logs.length} stored log entries.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClear}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Clear All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

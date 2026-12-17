"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { AuditActionBadge } from "@/components/AuditActionBadge";
import { getAuditLogs, type AuditLogEntry } from "@/lib/admin-api";

const PAGE_SIZE = 20;

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async (targetOffset = offset) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAuditLogs(PAGE_SIZE, targetOffset);
      setLogs(res.logs);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    let cancelled = false;
    getAuditLogs(PAGE_SIZE, offset)
      .then((res) => {
        if (cancelled) return;
        setLogs(res.logs);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Unable to load audit logs");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [offset]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.actorType.toLowerCase().includes(q) ||
        log.targetTable.toLowerCase().includes(q) ||
        (log.actorId?.toLowerCase().includes(q) ?? false) ||
        (log.ipAddress?.toLowerCase().includes(q) ?? false)
    );
  }, [logs, search]);

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter this page by action, actor, IP..."
            className="w-full rounded-xl border border-border bg-canvas py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted/60 focus:border-crimson focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-muted">
            Showing {filteredLogs.length} of {total} total events
          </p>
          <button
            type="button"
            onClick={() => fetchLogs(offset)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-parchment disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-parchment/55 text-xs font-semibold tracking-wide text-muted uppercase">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">IP Address</th>
                <th className="px-4 py-3">Metadata</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    Loading audit logs...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-canvas/60">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <AuditActionBadge action={log.action} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-ink">{log.actorType}</p>
                      <p className="font-mono text-[11px] text-muted">
                        {log.actorId ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-ink">{log.targetTable}</p>
                      <p className="font-mono text-[11px] text-muted">
                        {log.targetId ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted whitespace-nowrap">
                      {log.ipAddress ?? "—"}
                    </td>
                    <td className="max-w-xs px-4 py-3 font-mono text-[11px] text-muted">
                      {log.metadata ? (
                        <code className="break-all">
                          {JSON.stringify(log.metadata)}
                        </code>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border bg-canvas/50 px-4 py-3">
          <span className="text-xs text-muted">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setOffset((prev) => Math.max(0, prev - PAGE_SIZE));
              }}
              disabled={offset === 0 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-parchment disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setOffset((prev) => prev + PAGE_SIZE);
              }}
              disabled={offset + PAGE_SIZE >= total || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-parchment disabled:opacity-50"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

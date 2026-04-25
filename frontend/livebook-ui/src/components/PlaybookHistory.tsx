"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import HistoryNode, { type HistoryNodeData } from "./HistoryNode";

const API_BASE = "/api/backend";

interface Clause {
  clause_id: string;
  name?: string;
  positions?: {
    preferred?: string;
    fallback_1?: string;
    fallback_2?: string;
  };
  red_line?: string;
  escalation_trigger?: string;
  always_escalate?: boolean;
  keywords?: string[];
  negotiation_history?: unknown[];
  history?: ClauseHistory[];
  meta?: {
    version?: number;
    approved_by?: string;
    review_status?: string;
    pending_evolve?: boolean;
  };
}

interface ClauseHistory {
  version: number;
  approved_by?: string;
  timestamp?: string;
  action?: string;
  fields_snapshot?: Partial<Clause>;
}

type ClauseHistoryMap = Record<string, ClauseHistory[]>;

interface TimelineItem {
  item: HistoryNodeData;
  sortTime: number;
}

interface PlaybookHistoryProps {
  canRestore?: boolean;
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json();
}

function formatTimestamp(timestamp?: string) {
  if (!timestamp) return "Unknown date";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function truncate(value: string, maxLength = 180) {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, maxLength - 1).trimEnd()}...`;
}

function snapshotSummary(snapshot: Partial<Clause> | undefined) {
  if (!snapshot) return "Historical clause snapshot";

  const parts = [
    snapshot.positions?.preferred ? `Preferred: ${snapshot.positions.preferred}` : null,
    snapshot.positions?.fallback_1 ? `Fallback 1: ${snapshot.positions.fallback_1}` : null,
    snapshot.positions?.fallback_2 ? `Fallback 2: ${snapshot.positions.fallback_2}` : null,
    snapshot.red_line ? `Red line: ${snapshot.red_line}` : null,
    snapshot.escalation_trigger ? `Escalation: ${snapshot.escalation_trigger}` : null,
  ].filter((part): part is string => Boolean(part));

  if (parts.length === 0) return "Historical clause snapshot";
  return truncate(parts.join(" · "));
}

function snapshotForOverview(
  clause: Clause,
  snapshot: Partial<Clause> | undefined
): Record<string, unknown> {
  const overview = { ...clause, ...(snapshot ?? {}) } as Record<string, unknown>;
  delete overview.history;
  return overview as Record<string, unknown>;
}

function historySortTime(timestamp?: string) {
  if (!timestamp) return 0;
  const time = new Date(timestamp).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function newestHistoryEntry(entries: ClauseHistory[]) {
  return entries.reduce<ClauseHistory | undefined>((newest, entry) => {
    if (!newest) return entry;
    return historySortTime(entry.timestamp) > historySortTime(newest.timestamp)
      ? entry
      : newest;
  }, undefined);
}

function buildHistoryItem(
  clause: Clause,
  entry: ClauseHistory
): TimelineItem {
  const clauseName = entry.fields_snapshot?.name ?? clause.name ?? clause.clause_id;
  const action = entry.action ?? "change";
  const date = formatTimestamp(entry.timestamp);

  return {
    sortTime: historySortTime(entry.timestamp),
    item: {
      id: `${clause.clause_id}:${entry.version}:${entry.timestamp ?? "no-timestamp"}`,
      clauseId: clause.clause_id,
      clauseName,
      version: `v${entry.version}`,
      versionNumber: entry.version,
      date,
      timestampLabel: action === "restore" ? "Restored" : "Created",
      author: entry.approved_by ? `Approved by ${entry.approved_by}` : "Unknown approver",
      action,
      summary: snapshotSummary(entry.fields_snapshot),
      isActive: false,
      isCurrent: false,
      snapshot: snapshotForOverview(clause, entry.fields_snapshot),
    },
  };
}

function buildCurrentHistoryItem(
  clause: Clause,
  entries: ClauseHistory[]
): TimelineItem | null {
  const currentVersion = clause.meta?.version ?? 1;
  if (entries.length === 0 && currentVersion <= 1) return null;

  const currentVersionMarker =
    newestHistoryEntry(entries.filter((entry) => entry.version === currentVersion)) ??
    newestHistoryEntry(entries);
  const action = currentVersionMarker?.action ?? "current";
  const approvedBy = clause.meta?.approved_by || currentVersionMarker?.approved_by;
  const sortTime = currentVersionMarker?.timestamp
    ? historySortTime(currentVersionMarker.timestamp)
    : Number.MAX_SAFE_INTEGER;

  return {
    sortTime,
    item: {
      id: `${clause.clause_id}:current:${currentVersion}:${
        currentVersionMarker?.timestamp ?? "no-timestamp"
      }`,
      clauseId: clause.clause_id,
      clauseName: clause.name ?? clause.clause_id,
      version: `v${currentVersion}`,
      versionNumber: currentVersion,
      date: formatTimestamp(currentVersionMarker?.timestamp),
      timestampLabel: action === "restore" ? "Restored" : "Activated",
      author: approvedBy ? `Approved by ${approvedBy}` : "Current playbook version",
      action,
      summary: snapshotSummary(clause),
      isActive: false,
      isCurrent: true,
      snapshot: snapshotForOverview(clause, clause),
    },
  };
}

function getRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function formatFieldValue(value: unknown) {
  if (value === undefined || value === null || value === "") return "Not set";
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "Not set";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function formatFieldLabel(key: string) {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function PlaybookHistory({ canRestore = true }: PlaybookHistoryProps) {
  const [clauses, setClauses] = useState<Clause[]>([]);
  const [clauseHistory, setClauseHistory] = useState<ClauseHistoryMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [overviewItem, setOverviewItem] = useState<HistoryNodeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const clauseList = await apiJson<Clause[]>("/playbook");
      const historyPairs = await Promise.all(
        clauseList.map(async (clause) => {
          const history = await apiJson<ClauseHistory[]>(
            `/playbook/${encodeURIComponent(clause.clause_id)}/history`
          );
          return [clause.clause_id, history] as const;
        })
      );

      setClauses(clauseList);
      setClauseHistory(Object.fromEntries(historyPairs));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => window.clearTimeout(initial);
  }, [loadHistory]);

  const historyItems = useMemo(() => {
    const timelineItems = clauses.flatMap((clause) => {
      const entries = clauseHistory[clause.clause_id] ?? clause.history ?? [];
      const currentVersion = clause.meta?.version ?? 1;
      const currentItem = buildCurrentHistoryItem(clause, entries);
      const historicalItems = entries
        .filter((entry) => entry.version !== currentVersion)
        .map((entry) => buildHistoryItem(clause, entry));

      return currentItem ? [currentItem, ...historicalItems] : historicalItems;
    });

    timelineItems.sort((a, b) => {
      if (b.sortTime !== a.sortTime) return b.sortTime - a.sortTime;
      return b.item.versionNumber - a.item.versionNumber;
    });

    return timelineItems.map(({ item }, index) => ({
      ...item,
      isActive: index === 0,
    }));
  }, [clauseHistory, clauses]);

  const overviewPositions = getRecord(overviewItem?.snapshot.positions);
  const overviewMeta = getRecord(overviewItem?.snapshot.meta);

  const restoreVersion = useCallback(
    async (item: HistoryNodeData) => {
      const confirmed = window.confirm(
        `Restore ${item.clauseName} to ${item.version}?`
      );
      if (!confirmed) return;

      setRestoringId(item.id);
      setNotice(null);
      try {
        await apiJson<Clause>(
          `/playbook/${encodeURIComponent(item.clauseId)}/restore/${item.versionNumber}`,
          { method: "POST" }
        );
        await loadHistory();
        setNotice(`${item.clauseName} restored to ${item.version}.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setRestoringId(null);
      }
    },
    [loadHistory]
  );

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-900">
            Version History
          </h2>
          <p className="text-sm text-slate-500">
            Track playbook evolution and restore previous clause versions
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-siemens/20 bg-siemens-pale px-3 py-1.5 text-sm font-medium text-siemens-dark">
          <i className="ri-git-branch-line"></i>
          {historyItems.length} Versions
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-6">
        {error && (
          <div className="mb-4 flex shrink-0 items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadHistory()}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-4 shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        {isLoading && historyItems.length === 0 ? (
          <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-slate-500">
            Loading version history...
          </div>
        ) : historyItems.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
            No versions yet
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="w-max min-w-full px-6 py-8">
              <div className="relative flex w-max min-w-full items-start gap-8">
                {historyItems.length > 1 && (
                  <div className="absolute left-44 right-44 top-5 h-0.5 bg-slate-200" />
                )}
                {historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="relative flex w-[22rem] shrink-0 flex-col items-center"
                  >
                    <div
                      className={`z-10 mb-6 flex h-10 w-10 items-center justify-center rounded-full border-4 bg-white ${
                        item.isActive
                          ? "border-siemens text-siemens"
                          : "border-slate-300 text-slate-400"
                      }`}
                    >
                      <i className={item.isActive ? "ri-checkbox-circle-fill" : "ri-circle-line"} />
                    </div>
                    <HistoryNode
                      data={item}
                      canRevert={canRestore && !item.isCurrent}
                      isReverting={restoringId === item.id}
                      onViewOverview={setOverviewItem}
                      onRevert={restoreVersion}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {overviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-6">
          <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-siemens-dark">
                  Playbook overview
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {overviewItem.version} · {overviewItem.clauseName}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {overviewItem.timestampLabel}: {overviewItem.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOverviewItem(null)}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close overview"
              >
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>

            <div className="min-h-0 overflow-auto px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Clause ID
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {formatFieldValue(overviewItem.snapshot.clause_id)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Status
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {formatFieldValue(overviewMeta?.review_status)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Approved By
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {formatFieldValue(overviewMeta?.approved_by)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Always Escalate
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {formatFieldValue(overviewItem.snapshot.always_escalate)}
                  </p>
                </div>
              </div>

              {overviewPositions && (
                <div className="mt-6 space-y-4">
                  {Object.entries(overviewPositions).map(([key, value]) => (
                    <div key={key}>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {formatFieldLabel(key)}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {formatFieldValue(value)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Red Line
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {formatFieldValue(overviewItem.snapshot.red_line)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Escalation Trigger
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {formatFieldValue(overviewItem.snapshot.escalation_trigger)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Keywords
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {formatFieldValue(overviewItem.snapshot.keywords)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

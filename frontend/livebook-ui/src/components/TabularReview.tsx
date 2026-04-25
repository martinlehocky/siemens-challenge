"use client";

import { type MouseEvent as ReactMouseEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

const API_BASE = "/api/backend";
const ACCEPTED_TYPES =
  "application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx";

type UploadState = "idle" | "uploading" | "success" | "error";

interface TabularReviewSession {
  session_id: string;
  created_at: string;
  status: string;
  uploaded_by_role?: "business" | "lawyer";
  escalation_id?: string | null;
  playbook_hash: string;
  playbook_clause_count: number;
  contracts: TabularReviewContract[];
  rows: TabularReviewRow[];
  metrics: TabularReviewMetrics;
  applied_at?: string | null;
}

interface TabularReviewContract {
  contract_id: string;
  file_name: string;
  counterparty: string;
  matched_clause_count: number;
}

interface TabularReviewRow {
  row_id: string;
  contract_id: string;
  file_name: string;
  counterparty: string;
  clause_id: string;
  clause_name: string;
  playbook_version: number;
  clause_type: string;
  outcome: "preferred" | "fallback_1" | "fallback_2" | "red_line_breached";
  deviation_score: number;
  confidence: "low" | "medium" | "high";
  evidence: string;
  rationale: string;
  applied: boolean;
}

interface TabularReviewMetrics {
  contract_count: number;
  matched_clause_count: number;
  average_deviation: number;
  red_line_breaches: number;
  fallback_rows: number;
}

interface Clause {
  clause_id: string;
  name: string;
  positions?: {
    preferred?: string;
    fallback_1?: string;
    fallback_2?: string;
  };
  red_line?: string;
  escalation_trigger?: string;
}

interface TabularReviewProps {
  userRole: "business" | "lawyer";
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers:
      init?.body instanceof FormData
        ? init.headers
        : {
            "content-type": "application/json",
            ...(init?.headers ?? {}),
          },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json();
}

function formatLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isSupportedFile(file: File) {
  const lowerName = file.name.toLowerCase();
  return (
    file.type === "application/pdf" ||
    lowerName.endsWith(".pdf") ||
    lowerName.endsWith(".docx")
  );
}

const OUTCOME_STYLES: Record<TabularReviewRow["outcome"], string> = {
  preferred: "border-emerald-200 bg-emerald-50 text-emerald-700",
  fallback_1: "border-amber-200 bg-amber-50 text-amber-700",
  fallback_2: "border-orange-200 bg-orange-50 text-orange-700",
  red_line_breached: "border-red-200 bg-red-50 text-red-700",
};

const CONFIDENCE_STYLES: Record<TabularReviewRow["confidence"], string> = {
  high: "bg-emerald-100 text-emerald-700",
  medium: "bg-sky-100 text-sky-700",
  low: "bg-slate-100 text-slate-600",
};

type ColumnKey = "contract" | "counterparty" | "clause" | "outcome" | "confidence" | "applied";

const DEFAULT_COLUMN_WIDTHS: Record<ColumnKey, number> = {
  contract: 230,
  counterparty: 230,
  clause: 520,
  outcome: 190,
  confidence: 170,
  applied: 120,
};

const COLUMN_MIN_WIDTHS: Record<ColumnKey, number> = {
  contract: 160,
  counterparty: 170,
  clause: 260,
  outcome: 170,
  confidence: 150,
  applied: 95,
};

export default function TabularReview({ userRole }: TabularReviewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const resizeRef = useRef<{ key: ColumnKey; startX: number; startWidth: number } | null>(null);
  const [sessions, setSessions] = useState<TabularReviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<TabularReviewSession | null>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selectedClause, setSelectedClause] = useState<Clause | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [columnWidths, setColumnWidths] =
    useState<Record<ColumnKey, number>>(DEFAULT_COLUMN_WIDTHS);
  const [isResizingColumn, setIsResizingColumn] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [confidenceFilter, setConfidenceFilter] = useState("all");

  const refresh = useCallback(async () => {
    try {
      const reviewSessions = await apiJson<TabularReviewSession[]>("/tabular-review");
      const sorted = [...reviewSessions].sort((a, b) => b.created_at.localeCompare(a.created_at));
      setSessions(sorted);
      setError(null);
      setActiveSession((current) => {
        if (current) {
          return sorted.find((session) => session.session_id === current.session_id) ?? current;
        }
        return sorted[0] ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [refresh]);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      const active = resizeRef.current;
      if (!active) return;
      const minWidth = COLUMN_MIN_WIDTHS[active.key];
      const nextWidth = Math.max(minWidth, active.startWidth + event.clientX - active.startX);
      setColumnWidths((current) => ({ ...current, [active.key]: nextWidth }));
    };

    const handleMouseUp = () => {
      resizeRef.current = null;
      setIsResizingColumn(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  useEffect(() => {
    if (!isResizingColumn) return;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingColumn]);

  const rows = useMemo(() => activeSession?.rows ?? [], [activeSession?.rows]);
  const tableMinWidth = useMemo(
    () => Object.values(columnWidths).reduce((total, width) => total + width, 0),
    [columnWidths]
  );

  const startColumnResize = (event: ReactMouseEvent, key: ColumnKey) => {
    event.preventDefault();
    event.stopPropagation();
    resizeRef.current = {
      key,
      startX: event.clientX,
      startWidth: columnWidths[key],
    };
    setIsResizingColumn(true);
  };

  const headerCell = (key: ColumnKey, label: string, className = "") => (
    <th className={`relative select-none px-4 py-3 pr-7 ${className}`}>
      <span className="whitespace-nowrap">{label}</span>
      <button
        type="button"
        onMouseDown={(event) => startColumnResize(event, key)}
        className="group absolute right-0 top-0 flex h-full w-5 cursor-col-resize touch-none items-center justify-center gap-0.5 rounded-sm outline-none hover:bg-siemens-pale/60 focus:bg-siemens-pale/60"
        title={`Resize ${label}`}
        aria-label={`Resize ${label}`}
      >
        <span className="h-4 w-px rounded bg-slate-300 transition-colors group-hover:bg-siemens group-focus:bg-siemens" />
        <span className="h-4 w-px rounded bg-slate-300 transition-colors group-hover:bg-siemens group-focus:bg-siemens" />
      </button>
    </th>
  );

  const filteredRows = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return rows.filter((row) => {
      const haystack = [
        row.counterparty,
        row.file_name,
        row.clause_name,
        row.clause_type,
        row.outcome,
        row.evidence,
        row.rationale,
      ]
        .join(" ")
        .toLowerCase();
      const matchesSearch = !needle || haystack.includes(needle);
      const matchesOutcome = outcomeFilter === "all" || row.outcome === outcomeFilter;
      const matchesConfidence =
        confidenceFilter === "all" || row.confidence === confidenceFilter;
      return matchesSearch && matchesOutcome && matchesConfidence;
    });
  }, [confidenceFilter, outcomeFilter, rows, searchTerm]);

  const selectedRow = useMemo(
    () => rows.find((row) => row.row_id === selectedRowId) ?? filteredRows[0] ?? null,
    [filteredRows, rows, selectedRowId]
  );

  useEffect(() => {
    if (!selectedRow) {
      const timeout = window.setTimeout(() => {
        setSelectedClause(null);
      }, 0);
      return () => window.clearTimeout(timeout);
    }

    let cancelled = false;
    async function loadClause() {
      try {
        const clause = await apiJson<Clause>(
          `/playbook/${encodeURIComponent(selectedRow.clause_id)}`
        );
        if (!cancelled) setSelectedClause(clause);
      } catch {
        if (!cancelled) setSelectedClause(null);
      }
    }

    void loadClause();
    return () => {
      cancelled = true;
    };
  }, [selectedRow]);

  const getValidFiles = (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return null;
    const unsupported = files.find((file) => !isSupportedFile(file));
    if (unsupported) {
      setError(`${unsupported.name} is not supported. Use PDF or DOCX.`);
      setUploadState("error");
      return null;
    }
    setUploadState("idle");
    setError(null);
    setNotice(null);
    return files;
  };

  async function uploadFiles(files: File[]) {
    if (files.length === 0) {
      setError("Choose at least one negotiated contract.");
      setUploadState("error");
      return;
    }

    setUploadState("uploading");
    setError(null);
    setNotice(null);

    const formData = new FormData();
    files.forEach((file) => formData.append("file", file));
    formData.append("uploader_role", userRole);
    formData.append(
      "uploader_name",
      userRole === "business" ? "Business User" : "Legal Counsel"
    );
    formData.append(
      "uploader_email",
      userRole === "business" ? "business.user@siemens.com" : "legal@siemens.com"
    );

    try {
      const session = await apiJson<TabularReviewSession>("/tabular-review", {
        method: "POST",
        body: formData,
      });
      setActiveSession(session);
      setSelectedRowId(session.rows[0]?.row_id ?? null);
      setDetailOpen(false);
      setUploadState("success");
      setNotice(
        userRole === "business" && session.escalation_id
          ? "Deviation found. Escalated to Legal Counsel."
          : "Review session created."
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setUploadState("error");
    }
  }

  async function applyInsights() {
    if (!activeSession) return;
    setError(null);
    setNotice(null);
    try {
      const updated = await apiJson<TabularReviewSession>(
        `/tabular-review/${encodeURIComponent(activeSession.session_id)}/apply-insights`,
        {
          method: "POST",
          body: JSON.stringify({ include_low_confidence: false }),
        }
      );
      setActiveSession(updated);
      setNotice("Insights added to negotiation history. Evolve suggestions are ready for review.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <header className="shrink-0 border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-slate-900">Tabular Review</h2>
            <p className="text-sm text-slate-500">
              Compare negotiated contracts against the current playbook.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              <Metric label="Contracts" value={activeSession?.metrics.contract_count ?? 0} />
              <Metric label="Rows" value={activeSession?.metrics.matched_clause_count ?? 0} />
              <Metric
                label="Avg Dev"
                value={activeSession?.metrics.average_deviation.toFixed(2) ?? "0.00"}
              />
              <Metric label="Fallbacks" value={activeSession?.metrics.fallback_rows ?? 0} />
              <Metric label="Red Lines" value={activeSession?.metrics.red_line_breaches ?? 0} />
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-3">
            <select
              value={activeSession?.session_id ?? ""}
              onChange={(event) => {
                const session =
                  sessions.find((item) => item.session_id === event.target.value) ?? null;
                setActiveSession(session);
                setSelectedRowId(session?.rows[0]?.row_id ?? null);
                setDetailOpen(false);
              }}
              className="h-10 w-[min(360px,calc(100vw-5rem))] min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-siemens"
            >
              <option value="">No review session</option>
              {sessions.map((session) => (
                <option key={session.session_id} value={session.session_id}>
                  {new Date(session.created_at).toLocaleString()} - {session.metrics.contract_count}{" "}
                  contracts
                </option>
              ))}
            </select>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              multiple
              onChange={(event) => {
                const files = event.target.files ? getValidFiles(event.target.files) : null;
                event.currentTarget.value = "";
                if (files) void uploadFiles(files);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploadState === "uploading"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              title="Upload files"
              aria-label="Upload files"
            >
              <i
                className={
                  uploadState === "uploading" ? "ri-loader-4-line animate-spin" : "ri-add-line"
                }
              />
            </button>
          </div>
        </div>

        {(error || notice) && (
          <div
            className={`mt-3 rounded-lg border px-3 py-2 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error ?? notice}
          </div>
        )}
      </header>

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 overflow-hidden ${
          detailOpen && selectedRow ? "xl:grid-cols-[minmax(0,1fr)_minmax(360px,30vw)]" : ""
        }`}
      >
        <main
          className={`min-h-0 min-w-0 overflow-hidden ${
            detailOpen && selectedRow ? "xl:border-r xl:border-slate-200" : ""
          }`}
        >
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
            <div className="grid min-w-[280px] flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(220px,1fr)_170px_170px]">
              <div className="relative">
                <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search contract, counterparty, clause, evidence..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-siemens"
                />
              </div>
              <select
                value={outcomeFilter}
                onChange={(event) => setOutcomeFilter(event.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-siemens"
              >
                <option value="all">All outcomes</option>
                <option value="preferred">Preferred</option>
                <option value="fallback_1">Fallback 1</option>
                <option value="fallback_2">Fallback 2</option>
                <option value="red_line_breached">Red Line</option>
              </select>
              <select
                value={confidenceFilter}
                onChange={(event) => setConfidenceFilter(event.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-siemens"
              >
                <option value="all">All confidence</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            {userRole === "lawyer" ? (
              <button
                type="button"
                onClick={applyInsights}
                disabled={!activeSession || rows.length === 0 || Boolean(activeSession.applied_at)}
                className="h-10 max-w-full shrink-0 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {activeSession?.applied_at ? "Insights Applied" : "Generate Suggestions"}
              </button>
            ) : null}
          </div>

          <div className="h-full overflow-auto bg-white">
            {filteredRows.length === 0 ? (
              <div className="flex h-full items-center justify-center p-8 text-center text-sm text-slate-500">
                No tabular review rows yet.
              </div>
            ) : (
              <table
                className="w-full table-fixed border-collapse text-left text-sm"
                style={{ minWidth: tableMinWidth }}
              >
                <colgroup>
                  <col style={{ width: columnWidths.contract }} />
                  <col style={{ width: columnWidths.counterparty }} />
                  <col style={{ width: columnWidths.clause }} />
                  <col style={{ width: columnWidths.outcome }} />
                  <col style={{ width: columnWidths.confidence }} />
                  <col style={{ width: columnWidths.applied }} />
                </colgroup>
                <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {headerCell("contract", "Contract")}
                    {headerCell("counterparty", "Counterparty")}
                    {headerCell("clause", "Clause")}
                    {headerCell("outcome", "Outcome")}
                    {headerCell("confidence", "Confidence")}
                    {headerCell("applied", "Applied")}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.row_id}
                      onClick={() => {
                        setSelectedRowId(row.row_id);
                        setDetailOpen(true);
                      }}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        selectedRow?.row_id === row.row_id ? "bg-siemens-pale/50" : ""
                      }`}
                    >
                      <td className="truncate px-4 py-3 text-slate-700">
                        {row.file_name}
                      </td>
                      <td className="truncate px-4 py-3 text-slate-700">
                        {row.counterparty}
                      </td>
                      <td className="px-4 py-3">
                        <p className="truncate font-medium text-slate-900">{row.clause_name}</p>
                        <p className="text-xs text-slate-500">
                          v{row.playbook_version} - {row.clause_type}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`whitespace-nowrap rounded-full border px-2 py-1 text-xs font-semibold ${OUTCOME_STYLES[row.outcome]}`}
                        >
                          {formatLabel(row.outcome)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${CONFIDENCE_STYLES[row.confidence]}`}
                        >
                          {formatLabel(row.confidence)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {row.applied ? "Yes" : "No"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>

        {detailOpen && selectedRow ? (
          <aside className="min-h-0 min-w-0 overflow-y-auto bg-slate-50 p-5">
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-slate-500">{selectedRow.clause_id}</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">
                    {selectedRow.clause_name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedRow.counterparty} - {selectedRow.file_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  title="Close details"
                  aria-label="Close details"
                >
                  <i className="ri-close-line" />
                </button>
              </div>

              <DetailBlock title="Contract Evidence" body={selectedRow.evidence || "No evidence"} />
              <DetailBlock title="Rationale" body={selectedRow.rationale || "No rationale"} />

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h4 className="mb-3 text-sm font-semibold text-slate-900">Playbook Context</h4>
                <Field label="Preferred" value={selectedClause?.positions?.preferred} />
                <Field label="Fallback 1" value={selectedClause?.positions?.fallback_1} />
                <Field label="Fallback 2" value={selectedClause?.positions?.fallback_2} />
                <Field label="Red Line" value={selectedClause?.red_line} />
                <Field label="Escalation" value={selectedClause?.escalation_trigger} />
              </div>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-xl font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function DetailBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h4 className="mb-2 text-sm font-semibold text-slate-900">{title}</h4>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{body}</p>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div className="border-t border-slate-100 py-3 first:border-t-0 first:pt-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-slate-700">{value || "Not set"}</dd>
    </div>
  );
}

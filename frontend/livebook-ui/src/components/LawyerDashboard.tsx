"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:3020";

type ClauseStatus = "ok" | "review pending" | "evolve suggestion" | "escalated";

interface Clause {
  clause_id: string;
  name: string;
  positions?: Record<string, string>;
  red_line?: string;
  escalation_trigger?: string;
  always_escalate?: boolean;
  keywords?: string[];
  negotiation_history?: NegotiationHistory[];
  history?: ClauseHistory[];
  low_confidence?: boolean;
  status?: ClauseStatus;
  raw_source_segment?: string;
  meta?: {
    version?: number;
    approved_by?: string;
    review_status?: "pending" | "approved";
    pending_evolve?: boolean;
  };
}

interface NegotiationHistory {
  contract_id?: string;
  counterparty?: string;
  outcome?: string;
  jurisdiction?: string;
  amount?: string;
  escalated?: boolean;
  date?: string;
}

interface ClauseHistory {
  version: number;
  approved_by: string;
  timestamp: string;
  action: "edit" | "restore";
  fields_snapshot: Partial<Clause>;
}

interface EvolveSuggestion {
  id: string;
  clause_id: string;
  pattern_description: string;
  supporting_contracts: string[];
  proposed_change: Partial<Clause>;
  confidence: "low" | "medium" | "high";
}

interface EmailQueueEntry {
  id: string;
  subject: string;
  low_confidence: boolean;
  status: string;
  created_at: string;
  extracted?: {
    counterparty?: string;
    clauses?: Array<{ clause_id: string; outcome: string; escalated: boolean }>;
  };
}

const STATUS_STYLES: Record<string, string> = {
  ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "review pending": "bg-amber-50 text-amber-700 border-amber-200",
  "evolve suggestion": "bg-cyan-50 text-cyan-700 border-cyan-200",
  escalated: "bg-red-50 text-red-700 border-red-200",
};

function textFromChange(change: Partial<Clause>) {
  if (change.positions?.preferred) return change.positions.preferred;
  if (change.red_line) return change.red_line;
  return JSON.stringify(change, null, 2);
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

export default function LawyerDashboard() {
  const [clauses, setClauses] = useState<Clause[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedClause, setSelectedClause] = useState<Clause | null>(null);
  const [evolve, setEvolve] = useState<EvolveSuggestion[]>([]);
  const [emailQueue, setEmailQueue] = useState<EmailQueueEntry[]>([]);
  const [editDraft, setEditDraft] = useState<Partial<Clause>>({});
  const [evolveDraft, setEvolveDraft] = useState("");
  const [jurisdictionFilter, setJurisdictionFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"clauses" | "email">("clauses");

  const refresh = useCallback(async () => {
    try {
      const [clauseList, suggestions, queue] = await Promise.all([
        apiJson<Clause[]>("/playbook"),
        apiJson<EvolveSuggestion[]>("/evolve"),
        apiJson<EmailQueueEntry[]>("/email/queue"),
      ]);
      setClauses(clauseList);
      setEvolve(suggestions);
      setEmailQueue(queue);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const loadClause = useCallback(async (clauseId: string) => {
    const clause = await apiJson<Clause>(`/playbook/${encodeURIComponent(clauseId)}`);
    const history = await apiJson<ClauseHistory[]>(`/playbook/${encodeURIComponent(clauseId)}/history`);
    setSelectedId(clauseId);
    setSelectedClause({ ...clause, history });
    setEditDraft({
      name: clause.name ?? "",
      positions: {
        preferred: clause.positions?.preferred ?? "",
        fallback_1: clause.positions?.fallback_1 ?? "",
        fallback_2: clause.positions?.fallback_2 ?? "",
      },
      red_line: clause.red_line ?? "",
      escalation_trigger: clause.escalation_trigger ?? "",
      always_escalate: Boolean(clause.always_escalate),
      keywords: clause.keywords ?? [],
    });
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => {
      void refresh();
    }, 0);
    const interval = window.setInterval(refresh, 30_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [refresh]);

  useEffect(() => {
    if (selectedId) {
      const timeout = window.setTimeout(() => {
        loadClause(selectedId).catch((err) =>
          setError(err instanceof Error ? err.message : String(err))
        );
      }, 0);
      return () => window.clearTimeout(timeout);
    }
  }, [clauses, loadClause, selectedId]);

  const selectedSuggestion = useMemo(
    () => evolve.find((item) => item.clause_id === selectedClause?.clause_id),
    [evolve, selectedClause?.clause_id]
  );

  useEffect(() => {
    if (selectedSuggestion) {
      const timeout = window.setTimeout(() => {
        setEvolveDraft(textFromChange(selectedSuggestion.proposed_change));
      }, 0);
      return () => window.clearTimeout(timeout);
    }
  }, [selectedSuggestion]);

  const filteredNegotiations = useMemo(() => {
    const rows = selectedClause?.negotiation_history ?? [];
    return rows.filter((row) => {
      const jurisdictionOk =
        jurisdictionFilter === "all" || row.jurisdiction === jurisdictionFilter;
      const outcomeOk = outcomeFilter === "all" || row.outcome === outcomeFilter;
      return jurisdictionOk && outcomeOk;
    });
  }, [jurisdictionFilter, outcomeFilter, selectedClause?.negotiation_history]);

  const jurisdictions = useMemo(() => {
    const values = new Set(
      (selectedClause?.negotiation_history ?? [])
        .map((row) => row.jurisdiction)
        .filter(Boolean)
    );
    return Array.from(values);
  }, [selectedClause?.negotiation_history]);

  async function saveDraft() {
    if (!selectedClause) return;
    await apiJson<Clause>(`/playbook/${selectedClause.clause_id}`, {
      method: "PATCH",
      body: JSON.stringify(editDraft),
    });
    await refresh();
  }

  async function approveClause() {
    if (!selectedClause) return;
    await apiJson<Clause>(`/playbook/${selectedClause.clause_id}/approve`, {
      method: "POST",
      body: JSON.stringify({ approved_by: "lawyer" }),
    });
    await refresh();
  }

  async function restoreVersion(version: number) {
    if (!selectedClause) return;
    await apiJson<Clause>(
      `/playbook/${selectedClause.clause_id}/restore/${version}`,
      { method: "POST" }
    );
    await refresh();
  }

  async function approveEvolve(suggestion: EvolveSuggestion) {
    try {
      const proposed_change = suggestion.proposed_change.positions?.preferred
        ? { positions: { preferred: evolveDraft } }
        : suggestion.proposed_change.red_line
          ? { red_line: evolveDraft }
          : suggestion.proposed_change;
      await apiJson<Clause>(`/evolve/${suggestion.id}/approve`, {
        method: "POST",
        body: JSON.stringify({ proposed_change }),
      });
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error && err.message.includes("modified")
          ? "Clause was modified - please review again"
          : String(err)
      );
    }
  }

  async function rejectEvolve(suggestionId: string) {
    await apiJson<EvolveSuggestion>(`/evolve/${suggestionId}/reject`, {
      method: "POST",
    });
    await refresh();
  }

  async function reviewEmail(id: string, action: "approve" | "reject") {
    await apiJson<EmailQueueEntry>(`/email/queue/${id}/${action}`, {
      method: "POST",
    });
    await refresh();
  }

  function updateDraftField(field: keyof Clause, value: string | boolean | string[]) {
    setEditDraft((prev) => ({ ...prev, [field]: value }));
  }

  function updatePositionField(field: "preferred" | "fallback_1" | "fallback_2", value: string) {
    setEditDraft((prev) => ({
      ...prev,
      positions: {
        preferred: prev.positions?.preferred ?? "",
        fallback_1: prev.positions?.fallback_1 ?? "",
        fallback_2: prev.positions?.fallback_2 ?? "",
        [field]: value,
      },
    }));
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      <section className="w-[420px] border-r border-slate-200 bg-white flex flex-col">
        <header className="px-5 py-4 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Lawyer Dashboard</h2>
              <p className="text-sm text-slate-500">Clauses, review, evolve, email queue</p>
            </div>
            <button
              onClick={refresh}
              className="w-10 h-10 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title="Refresh"
            >
              <i className="ri-refresh-line" />
            </button>
          </div>
          {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
          <div className="mt-4 grid grid-cols-2 rounded-lg border border-slate-200 p-1">
            {(["clauses", "email"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-md px-3 py-2 text-sm font-medium ${
                  activeTab === tab ? "bg-slate-900 text-white" : "text-slate-600"
                }`}
              >
                {tab === "clauses" ? "Clauses" : "Email Queue"}
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {activeTab === "clauses" &&
            clauses.map((clause) => {
              const status = clause.status ?? "ok";
              const lastHistory = clause.negotiation_history?.at(-1);
              return (
                <button
                  key={clause.clause_id}
                  onClick={() => loadClause(clause.clause_id)}
                  className={`w-full text-left px-5 py-4 border-b border-slate-100 hover:bg-slate-50 ${
                    selectedId === clause.clause_id ? "bg-siemens-pale/50" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{clause.name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {clause.positions?.preferred ?? "No preferred position"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-1 text-[11px] font-semibold ${
                        STATUS_STYLES[status]
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Last counterparty: {lastHistory?.counterparty ?? "none"}
                  </p>
                </button>
              );
            })}

          {activeTab === "email" &&
            emailQueue.map((entry) => (
              <div key={entry.id} className="px-5 py-4 border-b border-slate-100">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{entry.subject || entry.id}</p>
                    <p className="text-xs text-slate-500">
                      {entry.extracted?.counterparty || "Unknown counterparty"}
                    </p>
                  </div>
                  {entry.low_confidence && (
                    <span className="rounded-full border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">
                      low confidence
                    </span>
                  )}
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  {(entry.extracted?.clauses ?? []).map((clause) => (
                    <p key={`${entry.id}-${clause.clause_id}`}>
                      {clause.clause_id}: {clause.outcome}
                      {clause.escalated ? " - escalated" : ""}
                    </p>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => reviewEmail(entry.id, "approve")}
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => reviewEmail(entry.id, "reject")}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
        </div>
      </section>

      <section className="flex-1 overflow-y-auto">
        {!selectedClause ? (
          <div className="flex h-full items-center justify-center text-slate-500">
            Select a clause to review source, edits, history, and negotiations.
          </div>
        ) : (
          <div className="mx-auto max-w-6xl space-y-5 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-mono text-slate-500">{selectedClause.clause_id}</p>
                <h1 className="text-2xl font-semibold">{selectedClause.name}</h1>
                <p className="mt-1 text-sm text-slate-500">
                  v{selectedClause.meta?.version ?? 1} · {selectedClause.meta?.review_status ?? "pending"}
                </p>
              </div>
              <button
                onClick={approveClause}
                className="rounded-lg bg-siemens px-4 py-2 text-sm font-semibold text-white hover:bg-siemens-dark"
              >
                <i className="ri-check-line mr-2" />
                Approve
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
              <div className="space-y-5">
                <section className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Structured Data</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={saveDraft}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        onClick={() =>
                          setEditDraft({
                            name: selectedClause.name ?? "",
                            positions: {
                              preferred: selectedClause.positions?.preferred ?? "",
                              fallback_1: selectedClause.positions?.fallback_1 ?? "",
                              fallback_2: selectedClause.positions?.fallback_2 ?? "",
                            },
                            red_line: selectedClause.red_line ?? "",
                            escalation_trigger: selectedClause.escalation_trigger ?? "",
                            always_escalate: Boolean(selectedClause.always_escalate),
                            keywords: selectedClause.keywords ?? [],
                          })
                        }
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-500">
                      Name
                      <input
                        value={editDraft.name ?? ""}
                        onChange={(event) => updateDraftField("name", event.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">
                      Keywords
                      <input
                        value={(editDraft.keywords ?? []).join(", ")}
                        onChange={(event) =>
                          updateDraftField(
                            "keywords",
                            event.target.value.split(",").map((item) => item.trim()).filter(Boolean)
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                      />
                    </label>
                    {(["preferred", "fallback_1", "fallback_2"] as const).map((field) => (
                      <label key={field} className="text-xs font-semibold text-slate-500">
                        {field}
                        <textarea
                          value={editDraft.positions?.[field] ?? ""}
                          onChange={(event) => updatePositionField(field, event.target.value)}
                          className="mt-1 h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                        />
                      </label>
                    ))}
                    <label className="text-xs font-semibold text-slate-500">
                      Red line
                      <textarea
                        value={editDraft.red_line ?? ""}
                        onChange={(event) => updateDraftField("red_line", event.target.value)}
                        className="mt-1 h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">
                      Escalation trigger
                      <textarea
                        value={editDraft.escalation_trigger ?? ""}
                        onChange={(event) => updateDraftField("escalation_trigger", event.target.value)}
                        className="mt-1 h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(editDraft.always_escalate)}
                        onChange={(event) => updateDraftField("always_escalate", event.target.checked)}
                        className="h-4 w-4"
                      />
                      Always escalate
                    </label>
                  </div>
                </section>

                {selectedSuggestion && (
                  <section className="rounded-lg border border-cyan-200 bg-cyan-50 p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-cyan-950">Evolve Suggestion</h3>
                        <p className="mt-1 text-sm text-cyan-900">
                          {selectedSuggestion.pattern_description}
                        </p>
                        <textarea
                          value={evolveDraft}
                          onChange={(event) => setEvolveDraft(event.target.value)}
                          className="mt-3 h-24 w-full rounded-lg border border-cyan-200 bg-white/80 p-3 text-sm outline-none focus:border-cyan-700"
                        />
                        <p className="mt-2 text-xs text-cyan-800">
                          Evidence: {selectedSuggestion.supporting_contracts.join(", ") || "none"} ·{" "}
                          {selectedSuggestion.confidence}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          onClick={() => approveEvolve(selectedSuggestion)}
                          className="rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => rejectEvolve(selectedSuggestion.id)}
                          className="rounded-lg border border-cyan-300 px-3 py-2 text-xs font-semibold text-cyan-800"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                <section className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-semibold">Negotiation History</h3>
                    <div className="flex gap-2">
                      <select
                        value={jurisdictionFilter}
                        onChange={(event) => setJurisdictionFilter(event.target.value)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        <option value="all">All jurisdictions</option>
                        {jurisdictions.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                      <select
                        value={outcomeFilter}
                        onChange={(event) => setOutcomeFilter(event.target.value)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        <option value="all">All outcomes</option>
                        <option value="preferred">preferred</option>
                        <option value="fallback_1">fallback_1</option>
                        <option value="fallback_2">fallback_2</option>
                        <option value="red_line_breached">red_line_breached</option>
                      </select>
                    </div>
                  </div>
                  {filteredNegotiations.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">No negotiation history yet</p>
                  ) : (
                    <div className="mt-4 divide-y divide-slate-100">
                      {filteredNegotiations.map((row, index) => (
                        <div key={`${row.contract_id}-${index}`} className="py-3 text-sm">
                          <p className="font-semibold">{row.contract_id ?? "Contract"}</p>
                          <p className="text-slate-600">
                            {row.counterparty ?? "Unknown"} · {row.jurisdiction ?? "n/a"} ·{" "}
                            {row.outcome ?? "n/a"} · {row.escalated ? "escalated" : "not escalated"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <aside className="space-y-5">
                <section className="rounded-lg border border-slate-200 bg-white p-5">
                  <h3 className="font-semibold">Raw Source</h3>
                  <p className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                    {selectedClause.raw_source_segment || "No source text available"}
                  </p>
                </section>

                <section className="rounded-lg border border-slate-200 bg-white p-5">
                  <h3 className="font-semibold">Version History</h3>
                  {(selectedClause.history ?? []).length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">No versions yet</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {(selectedClause.history ?? []).map((entry) => (
                        <div key={`${entry.version}-${entry.timestamp}`} className="rounded-lg border border-slate-100 p-3">
                          <p className="text-sm font-semibold">
                            v{entry.version} · {entry.action}
                          </p>
                          <p className="text-xs text-slate-500">
                            {entry.approved_by} · {new Date(entry.timestamp).toLocaleString()}
                          </p>
                          <button
                            onClick={() => restoreVersion(entry.version)}
                            className="mt-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </aside>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

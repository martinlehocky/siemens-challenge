"use client";

import { useEffect, useState } from "react";

const API_BASE = "http://localhost:3020";

interface ReviewClause {
  clause_id: string;
  name: string;
  positions?: Record<string, string>;
  red_line?: string;
  escalation_trigger?: string;
  always_escalate?: boolean;
  keywords?: string[];
  low_confidence?: boolean;
  meta?: { review_status?: string; version?: number };
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export default function ReviewPage() {
  const [clauses, setClauses] = useState<ReviewClause[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const list = await apiJson<ReviewClause[]>("/playbook/review");
      setClauses(list);
      setDrafts(
        Object.fromEntries(
          list.map((clause) => [
            clause.clause_id,
            JSON.stringify({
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
            }),
          ])
        )
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  async function save(clauseId: string) {
    await apiJson(`/playbook/${clauseId}`, {
      method: "PATCH",
      body: drafts[clauseId],
    });
    await refresh();
  }

  function draftFor(clause: ReviewClause) {
    return JSON.parse(drafts[clause.clause_id] ?? "{}") as {
      name?: string;
      positions?: Record<string, string>;
      red_line?: string;
      escalation_trigger?: string;
      always_escalate?: boolean;
      keywords?: string[];
    };
  }

  function updateDraft(clauseId: string, updater: (draft: ReturnType<typeof draftFor>) => ReturnType<typeof draftFor>) {
    setDrafts((prev) => {
      const next = updater(JSON.parse(prev[clauseId] ?? "{}"));
      return { ...prev, [clauseId]: JSON.stringify(next) };
    });
  }

  async function approve(clauseId: string) {
    await apiJson(`/playbook/${clauseId}/approve`, {
      method: "POST",
      body: JSON.stringify({ approved_by: "lawyer" }),
    });
    await refresh();
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Playbook Review</h1>
            <p className="text-sm text-slate-500">Low-confidence and pending clauses first</p>
          </div>
          <button
            onClick={refresh}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
          >
            Refresh
          </button>
        </header>

        {error && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="space-y-4">
          {clauses.map((clause) => (
            <section key={clause.clause_id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-slate-500">{clause.clause_id}</p>
                  <h2 className="text-lg font-semibold">{clause.name}</h2>
                  <div className="mt-2 flex gap-2 text-xs font-semibold">
                    <span className={`rounded-full border px-2 py-1 ${clause.low_confidence ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                      {clause.low_confidence ? "low confidence" : "ok"}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-slate-600">
                      {clause.meta?.review_status ?? "pending"}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => approve(clause.clause_id)}
                  className="rounded-lg bg-siemens px-4 py-2 text-sm font-semibold text-white"
                >
                  Approve
                </button>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="text-xs font-semibold text-slate-500">
                  Name
                  <input
                    value={draftFor(clause).name ?? ""}
                    onChange={(event) =>
                      updateDraft(clause.clause_id, (draft) => ({ ...draft, name: event.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-500">
                  Keywords
                  <input
                    value={(draftFor(clause).keywords ?? []).join(", ")}
                    onChange={(event) =>
                      updateDraft(clause.clause_id, (draft) => ({
                        ...draft,
                        keywords: event.target.value.split(",").map((item) => item.trim()).filter(Boolean),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                  />
                </label>
                {(["preferred", "fallback_1", "fallback_2"] as const).map((field) => (
                  <label key={field} className="text-xs font-semibold text-slate-500">
                    {field}
                    <textarea
                      value={draftFor(clause).positions?.[field] ?? ""}
                      onChange={(event) =>
                        updateDraft(clause.clause_id, (draft) => ({
                          ...draft,
                          positions: {
                            preferred: draft.positions?.preferred ?? "",
                            fallback_1: draft.positions?.fallback_1 ?? "",
                            fallback_2: draft.positions?.fallback_2 ?? "",
                            [field]: event.target.value,
                          },
                        }))
                      }
                      className="mt-1 h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                    />
                  </label>
                ))}
                <label className="text-xs font-semibold text-slate-500">
                  Red line
                  <textarea
                    value={draftFor(clause).red_line ?? ""}
                    onChange={(event) =>
                      updateDraft(clause.clause_id, (draft) => ({ ...draft, red_line: event.target.value }))
                    }
                    className="mt-1 h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-500">
                  Escalation trigger
                  <textarea
                    value={draftFor(clause).escalation_trigger ?? ""}
                    onChange={(event) =>
                      updateDraft(clause.clause_id, (draft) => ({
                        ...draft,
                        escalation_trigger: event.target.value,
                      }))
                    }
                    className="mt-1 h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(draftFor(clause).always_escalate)}
                    onChange={(event) =>
                      updateDraft(clause.clause_id, (draft) => ({
                        ...draft,
                        always_escalate: event.target.checked,
                      }))
                    }
                    className="h-4 w-4"
                  />
                  Always escalate
                </label>
              </div>
              <button
                onClick={() => save(clause.clause_id)}
                className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              >
                Save edits
              </button>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

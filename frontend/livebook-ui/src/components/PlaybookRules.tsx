"use client";

import { useState, useEffect } from "react";

interface PlaybookPosition {
  preferred: string;
  fallback_1: string;
  fallback_2: string;
}

interface PlaybookMeta {
  version: number;
  approved_by: string;
  pending_evolve: boolean;
}

interface PlaybookRule {
  clause_id: string;
  name: string;
  positions: PlaybookPosition;
  red_line: string;
  always_escalate: boolean;
  escalation_trigger: string;
  keywords: string[];
  meta: PlaybookMeta;
}

type LoadingState = "loading" | "error" | "empty" | "success";

export default function PlaybookRules() {
  const [rules, setRules] = useState<PlaybookRule[]>([]);
  const [state, setState] = useState<LoadingState>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/playbook")
      .then(async (res) => {
        if (res.status === 404) {
          setState("empty");
          return;
        }
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!Array.isArray(data) || data.length === 0) {
          setState("empty");
          return;
        }
        setRules(data);
        setState("success");
      })
      .catch((err) => {
        console.error("[FRONTEND] Failed to fetch playbook:", err);
        setErrorMessage(err instanceof Error ? err.message : String(err));
        setState("error");
      });
  }, []);

  const filteredRules = rules.filter((rule) => {
    const term = searchTerm.toLowerCase();
    return (
      rule.name.toLowerCase().includes(term) ||
      rule.clause_id.toLowerCase().includes(term) ||
      rule.keywords.some((k) => k.toLowerCase().includes(term))
    );
  });

  if (state === "loading") {
    return (
      <div className="flex flex-col h-screen bg-gray-50">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Playbook Rules</h2>
            <p className="text-sm text-slate-500">Loading playbook data...</p>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-siemens/20 border-t-siemens rounded-full animate-spin"></div>
            <p className="text-sm text-slate-500">Loading rules...</p>
          </div>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex flex-col h-screen bg-gray-50">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Playbook Rules</h2>
            <p className="text-sm text-slate-500">Error loading playbook</p>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-red-50 mb-3">
              <i className="ri-error-warning-line text-xl text-red-600"></i>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">Failed to load playbook</h3>
            <p className="text-sm text-slate-500 mb-4">{errorMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-siemens text-white text-sm font-medium hover:bg-siemens-dark transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (state === "empty") {
    return (
      <div className="flex flex-col h-screen bg-gray-50">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Playbook Rules</h2>
            <p className="text-sm text-slate-500">No playbook uploaded yet</p>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-100 mb-3">
              <i className="ri-book-open-line text-xl text-slate-400"></i>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">No Playbook Found</h3>
            <p className="text-sm text-slate-500">
              Upload a playbook PDF to see your legal rules here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Playbook Rules</h2>
          <p className="text-sm text-slate-500">
            Browse and search the legal playbook rule library
          </p>
        </div>
        <div className="text-xs text-slate-500">
          {rules.length} rules in library
        </div>
      </header>

      {/* Search */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex-shrink-0">
        <div className="relative max-w-md">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search rules by ID, title, or keyword..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens transition-all"
          />
        </div>
      </div>

      {/* Rules Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto">
          {filteredRules.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <i className="ri-search-line text-xl text-slate-400"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">No rules found</h3>
              <p className="text-sm text-slate-500">
                Try adjusting your search criteria.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredRules.map((rule) => (
              <div
                key={rule.clause_id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <div className="px-5 py-4">
                  {/* Top row: clause_id + pending badge */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-siemens bg-siemens-pale px-2 py-1 rounded">
                        {rule.clause_id}
                      </span>
                      {rule.meta.pending_evolve && (
                        <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded-full border border-amber-200">
                          Pending Review
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-semibold text-slate-900 mb-2">
                    {rule.name}
                  </h3>

                  {/* Keywords */}
                  {rule.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {rule.keywords.slice(0, 6).map((kw) => (
                        <span
                          key={kw}
                          className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full"
                        >
                          {kw}
                        </span>
                      ))}
                      {rule.keywords.length > 6 && (
                        <span className="text-xs text-slate-400 px-1">
                          +{rule.keywords.length - 6} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Escalation warning */}
                  {rule.always_escalate && (
                    <div className="flex items-start gap-2 mb-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                      <i className="ri-alert-line text-amber-600 mt-0.5 text-sm"></i>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        <span className="font-semibold">Escalation trigger:</span>{" "}
                        {rule.escalation_trigger}
                      </p>
                    </div>
                  )}

                  {/* Expand button */}
                  <button
                    onClick={() =>
                      setExpandedId(expandedId === rule.clause_id ? null : rule.clause_id)
                    }
                    className="flex items-center gap-1.5 text-sm font-medium text-siemens hover:text-siemens-dark transition-colors"
                  >
                    <i
                      className={`ri-arrow-down-s-line transition-transform ${
                        expandedId === rule.clause_id ? "rotate-180" : ""
                      }`}
                    ></i>
                    {expandedId === rule.clause_id ? "Hide Positions" : "View Positions"}
                  </button>
                </div>

                {/* Expanded positions */}
                {expandedId === rule.clause_id && (
                  <div className="px-5 pb-5 border-t border-slate-100 bg-slate-50/50 space-y-4">
                    {/* Standard / Preferred */}
                    <div className="pt-3">
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-2 h-2 rounded-full bg-siemens"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Standard Position
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.positions.preferred}
                      </p>
                    </div>

                    {/* Fallback 1 */}
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Fallback
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.positions.fallback_1}
                      </p>
                    </div>

                    {/* Fallback 2 */}
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Secondary Fallback
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.positions.fallback_2}
                      </p>
                    </div>

                    {/* Red Line */}
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Red Line
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.red_line}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

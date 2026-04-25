"use client";

import { useState, useEffect } from "react";

type Category = "all" | "liability" | "termination" | "payment" | "ip" | "data" | "warranty";

interface PlaybookRule {
  id: string;
  title: string;
  category: Category;
  categoryLabel: string;
  description: string;
  standardPosition: string;
  fallback: string;
  fallback2?: string;
  redLine: string;
  lastUpdated: string;
}

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "all", label: "All Rules" },
  { value: "liability", label: "Liability" },
  { value: "termination", label: "Termination" },
  { value: "payment", label: "Payment" },
  { value: "ip", label: "IP & Licensing" },
  { value: "data", label: "Data Protection" },
  { value: "warranty", label: "Warranty" },
];

function inferCategory(name: string): Category {
  const lower = name.toLowerCase();
  if (lower.includes("liabilit") || lower.includes("indemnif")) return "liability";
  if (lower.includes("terminat") || lower.includes("exit")) return "termination";
  if (lower.includes("payment") || lower.includes("invoice")) return "payment";
  if (lower.includes("ip") || lower.includes("intellectual property") || lower.includes("licens")) return "ip";
  if (lower.includes("data") || lower.includes("gdpr") || lower.includes("privacy")) return "data";
  if (lower.includes("warrant")) return "warranty";
  return "liability";
}

interface PlaybookRulesProps {
  refreshKey?: number;
}

export default function PlaybookRules({ refreshKey }: PlaybookRulesProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rules, setRules] = useState<PlaybookRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/playbook");
        if (!res.ok) {
          const text = await res.text();
          setError(text || `Failed to load playbook (${res.status})`);
          setRules([]);
          return;
        }
        const data = await res.json();
        const arr = Array.isArray(data) ? data : [];
        const mapped: PlaybookRule[] = arr.map((item: any) => {
          const cat = inferCategory(item.name || "");
          return {
            id: item.clause_id || "unknown",
            title: item.name || "Untitled Rule",
            category: cat,
            categoryLabel: CATEGORIES.find((c) => c.value === cat)?.label || "General",
            description: item.escalation_trigger || "",
            standardPosition: item.positions?.preferred || "",
            fallback: item.positions?.fallback_1 || "",
            fallback2: item.positions?.fallback_2 || "",
            redLine: item.red_line || "",
            lastUpdated: item.meta?.version ? `v${item.meta.version}` : "",
          };
        });
        setRules(mapped);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
        setRules([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [refreshKey]);

  const filteredRules = rules.filter((rule) => {
    const matchesSearch =
      rule.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.id.includes(searchTerm);
    const matchesCategory =
      activeCategory === "all" || rule.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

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

      {/* Search & Filters */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 space-y-3 flex-shrink-0">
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
        <div className="flex items-center gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeCategory === cat.value
                  ? "bg-siemens text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rules Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto">
          {loading && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-10 h-10 border-3 border-siemens/20 border-t-siemens rounded-full animate-spin mb-3"></div>
              <p className="text-sm text-slate-500">Loading playbook...</p>
            </div>
          )}

          {error && !loading && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mb-3">
                <i className="ri-error-warning-line text-xl text-red-500"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                Failed to load playbook
              </h3>
              <p className="text-sm text-slate-500">{error}</p>
            </div>
          )}

          {!loading && !error && filteredRules.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <i className="ri-search-line text-xl text-slate-400"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                No rules found
              </h3>
              <p className="text-sm text-slate-500">
                {rules.length === 0
                  ? "Upload a playbook to see rules here."
                  : "Try adjusting your search or filter criteria."}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredRules.map((rule) => (
              <div
                key={rule.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <div className="px-5 py-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-siemens bg-siemens-pale px-2 py-1 rounded">
                        {rule.id}
                      </span>
                      <span className="text-xs text-slate-400">
                        {rule.lastUpdated}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                      {rule.categoryLabel}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mb-1">
                    {rule.title}
                  </h3>
                  <p className="text-sm text-slate-500 mb-4 leading-relaxed">
                    {rule.description}
                  </p>

                  <button
                    onClick={() =>
                      setExpandedId(expandedId === rule.id ? null : rule.id)
                    }
                    className="flex items-center gap-1.5 text-sm font-medium text-siemens hover:text-siemens-dark transition-colors"
                  >
                    <i
                      className={`ri-arrow-down-s-line transition-transform ${
                        expandedId === rule.id ? "rotate-180" : ""
                      }`}
                    ></i>
                    {expandedId === rule.id
                      ? "Hide Positions"
                      : "View Positions"}
                  </button>
                </div>

                {expandedId === rule.id && (
                  <div className="px-5 pb-5 border-t border-slate-100 bg-slate-50/50 space-y-3">
                    <div className="pt-3">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-2 h-2 rounded-full bg-siemens"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Standard Position
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.standardPosition}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Fallback 1
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.fallback}
                      </p>
                    </div>

                    {rule.fallback2 && (
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-2 h-2 rounded-full bg-amber-400"></div>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                            Fallback 2
                          </span>
                        </div>
                        <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                          {rule.fallback2}
                        </p>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Red Line
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.redLine}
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

"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../app/context/AuthContext";
import AIGeneratePromptModal from "./AIGeneratePromptModal";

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
  alwaysEscalate?: boolean;
  keywords?: string[];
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

interface RawBackendRule {
  clause_id: string;
  name: string;
  positions?: {
    preferred?: string;
    fallback_1?: string;
    fallback_2?: string;
  };
  red_line?: string;
  escalation_trigger?: string;
  always_escalate?: boolean;
  keywords?: string[];
  meta?: {
    version?: number;
    approved_by?: string;
    pending_evolve?: boolean;
  };
}

export default function PlaybookRules({ refreshKey }: PlaybookRulesProps) {
  const { userRole } = useAuth();
  const isLawyer = userRole === "lawyer";

  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rules, setRules] = useState<PlaybookRule[]>([]);
  const [rawRules, setRawRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editingRawRule, setEditingRawRule] = useState<any>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form state
  const [formClauseId, setFormClauseId] = useState("");
  const [formName, setFormName] = useState("");
  const [formPreferred, setFormPreferred] = useState("");
  const [formFallback1, setFormFallback1] = useState("");
  const [formFallback2, setFormFallback2] = useState("");
  const [formRedLine, setFormRedLine] = useState("");
  const [formEscalationTrigger, setFormEscalationTrigger] = useState("");
  const [formAlwaysEscalate, setFormAlwaysEscalate] = useState(false);
  const [formKeywords, setFormKeywords] = useState("");

  // AI modal state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiModalDefaultPrompt, setAiModalDefaultPrompt] = useState("");

  // Delete confirmation
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadPlaybook = async () => {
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
      setRawRules(arr);
      const mapped: PlaybookRule[] = arr.map((item: RawBackendRule) => {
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
          alwaysEscalate: item.always_escalate,
          keywords: item.keywords,
        };
      });
      setRules(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
      setRules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlaybook();
  }, [refreshKey]);

  const getNextClauseId = () => {
    const nums = rules
      .map((r) => {
        const m = r.id.match(/clause_(\d+)(?:_(\d+))?/);
        if (!m) return 0;
        return parseInt(m[1]) * 100 + (m[2] ? parseInt(m[2]) : 0);
      })
      .filter((n) => !isNaN(n));
    const max = nums.length > 0 ? Math.max(...nums) : 0;
    const next = Math.floor(max / 100) + 1;
    return `clause_${next}`;
  };

  const openCreateModal = () => {
    setEditingRuleId(null);
    setEditingRawRule(null);
    setFormClauseId(getNextClauseId());
    setFormName("");
    setFormPreferred("");
    setFormFallback1("");
    setFormFallback2("");
    setFormRedLine("");
    setFormEscalationTrigger("");
    setFormAlwaysEscalate(false);
    setFormKeywords("");
    setSaveError("");
    setSaveSuccess(false);
    setModalOpen(true);
  };

  const openEditModal = (rule: PlaybookRule) => {
    const raw = rawRules.find((r) => r.clause_id === rule.id);
    setEditingRuleId(rule.id);
    setEditingRawRule(raw || null);
    setFormClauseId(rule.id);
    setFormName(rule.title);
    setFormPreferred(rule.standardPosition);
    setFormFallback1(rule.fallback);
    setFormFallback2(rule.fallback2 || "");
    setFormRedLine(rule.redLine);
    setFormEscalationTrigger(rule.description);
    setFormAlwaysEscalate(rule.alwaysEscalate || false);
    setFormKeywords(rule.keywords?.join(", ") || "");
    setSaveError("");
    setSaveSuccess(false);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formPreferred.trim() || !formRedLine.trim()) {
      setSaveError("Please fill in rule name, preferred position, and red line.");
      return;
    }

    setSaveLoading(true);
    setSaveError("");
    setSaveSuccess(false);

    let payload: any;

    if (editingRuleId && editingRawRule) {
      // Merge form changes into the original raw rule to preserve all fields
      payload = {
        ...editingRawRule,
        clause_id: formClauseId,
        name: formName,
        positions: {
          ...(editingRawRule.positions || {}),
          preferred: formPreferred,
          fallback_1: formFallback1,
          ...(formFallback2.trim() ? { fallback_2: formFallback2 } : {}),
        },
        red_line: formRedLine,
        escalation_trigger: formEscalationTrigger,
        always_escalate: formAlwaysEscalate,
        keywords: formKeywords.split(",").map((k) => k.trim()).filter(Boolean),
        meta: {
          ...(editingRawRule.meta || {}),
          approved_by: "Legal Counsel",
          pending_evolve: false,
        },
      };
    } else {
      // New rule — fresh payload
      payload = {
        clause_id: formClauseId,
        name: formName,
        positions: {
          preferred: formPreferred,
          fallback_1: formFallback1,
          ...(formFallback2.trim() ? { fallback_2: formFallback2 } : {}),
        },
        red_line: formRedLine,
        escalation_trigger: formEscalationTrigger,
        always_escalate: formAlwaysEscalate,
        keywords: formKeywords.split(",").map((k) => k.trim()).filter(Boolean),
        meta: {
          version: 1,
          approved_by: "Legal Counsel",
          pending_evolve: false,
        },
      };
    }

    try {
      const res = await fetch("/api/playbook", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify([payload]),
      });

      if (!res.ok) {
        const text = await res.text();
        setSaveError(`Save failed: ${text}`);
        return;
      }

      setSaveSuccess(true);
      await loadPlaybook();
      setTimeout(() => {
        setModalOpen(false);
        setSaveSuccess(false);
      }, 1200);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDelete = async (clauseId: string) => {
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/playbook/${encodeURIComponent(clauseId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const text = await res.text();
        setError(`Delete failed: ${text}`);
        return;
      }
      await loadPlaybook();
      setDeleteConfirmId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const openAiModal = () => {
    const context = editingRuleId
      ? `Improve the existing rule "${formName}" (clause_id: ${formClauseId}). Current red line: ${formRedLine}. Current preferred position: ${formPreferred}.`
      : `Create a new playbook rule with clause_id "${formClauseId}".`;
    setAiModalDefaultPrompt(context + "\n\nDescribe what you want:");
    setAiModalOpen(true);
  };

  const handleAiGenerated = (data: any) => {
    if (data.clause_id) setFormClauseId(data.clause_id);
    if (data.name) setFormName(data.name);
    if (data.positions?.preferred) setFormPreferred(data.positions.preferred);
    if (data.positions?.fallback_1 !== undefined) setFormFallback1(data.positions.fallback_1);
    if (data.positions?.fallback_2 !== undefined) setFormFallback2(data.positions.fallback_2);
    if (data.red_line) setFormRedLine(data.red_line);
    if (data.escalation_trigger !== undefined) setFormEscalationTrigger(data.escalation_trigger);
    if (data.always_escalate !== undefined) setFormAlwaysEscalate(data.always_escalate);
    if (data.keywords) setFormKeywords(data.keywords.join(", "));
  };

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
        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-500">
            {rules.length} rules in library
          </div>
          {isLawyer && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-siemens text-white text-sm font-medium hover:bg-siemens-dark transition-colors shadow-sm"
            >
              <i className="ri-add-line"></i>
              New Rule
            </button>
          )}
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
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                        {rule.categoryLabel}
                      </span>
                      {isLawyer && (
                        <>
                          <button
                            onClick={() => openEditModal(rule)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-siemens hover:bg-siemens-pale transition-colors"
                            title="Edit rule"
                          >
                            <i className="ri-pencil-line text-sm"></i>
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(rule.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Delete rule"
                          >
                            <i className="ri-delete-bin-line text-sm"></i>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mb-1">
                    {rule.title}
                  </h3>
                  <p className="text-sm text-slate-500 mb-4 leading-relaxed">
                    {rule.description}
                  </p>

                  {rule.keywords && rule.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {rule.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}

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

                {/* Delete confirmation */}
                {deleteConfirmId === rule.id && (
                  <div className="px-5 py-3 border-t border-red-100 bg-red-50">
                    <p className="text-sm text-red-700 mb-3">
                      <i className="ri-error-warning-line mr-1"></i>
                      Are you sure you want to delete this rule? This cannot be undone.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDelete(rule.id)}
                        disabled={deleteLoading}
                        className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                      >
                        {deleteLoading ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                          "Delete"
                        )}
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setModalOpen(false)}></div>
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-base font-semibold text-slate-900">
                {editingRuleId ? "Edit Rule" : "New Rule"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>

            <div className="px-6 py-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-mono text-siemens bg-siemens-pale px-2 py-1 rounded">
                  {formClauseId}
                </div>
                <button
                  onClick={openAiModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-siemens-pale text-siemens-dark text-xs font-medium hover:bg-siemens/10 transition-colors"
                >
                  <i className="ri-sparkling-line"></i>
                  Generate with AI
                </button>
              </div>

              <input
                type="text"
                placeholder="Rule name *"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <textarea
                placeholder="Preferred position *"
                value={formPreferred}
                onChange={(e) => setFormPreferred(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <textarea
                placeholder="Fallback 1"
                value={formFallback1}
                onChange={(e) => setFormFallback1(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <textarea
                placeholder="Fallback 2 (optional)"
                value={formFallback2}
                onChange={(e) => setFormFallback2(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <textarea
                placeholder="Red line *"
                value={formRedLine}
                onChange={(e) => setFormRedLine(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <textarea
                placeholder="Escalation trigger"
                value={formEscalationTrigger}
                onChange={(e) => setFormEscalationTrigger(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <input
                type="text"
                placeholder="Keywords (comma-separated)"
                value={formKeywords}
                onChange={(e) => setFormKeywords(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
              />

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={formAlwaysEscalate}
                  onChange={(e) => setFormAlwaysEscalate(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-siemens focus:ring-siemens"
                />
                Always escalate this rule to legal counsel
              </label>

              {saveError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  <i className="ri-error-warning-line mr-1.5"></i>
                  {saveError}
                </div>
              )}
              {saveSuccess && (
                <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                  <i className="ri-check-line mr-1.5"></i>
                  Rule saved successfully!
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0 bg-white">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saveLoading}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-siemens text-white text-sm font-medium hover:bg-siemens-dark transition-colors disabled:opacity-50"
              >
                {saveLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <i className="ri-check-line"></i>
                )}
                {editingRuleId ? "Save Changes" : "Create Rule"}
              </button>
            </div>
          </div>
        </div>
      )}

      <AIGeneratePromptModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onGenerated={handleAiGenerated}
        defaultPrompt={aiModalDefaultPrompt}
        clauseId={formClauseId}
      />
    </div>
  );
}

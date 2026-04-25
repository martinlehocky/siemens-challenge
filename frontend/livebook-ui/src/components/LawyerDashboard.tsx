"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../app/context/AuthContext";
import FormattedText from "./FormattedText";
import AIGeneratePromptModal from "./AIGeneratePromptModal";

interface PlaybookRule {
  clause_id: string;
  name: string;
  positions: {
    preferred: string;
    fallback_1: string;
    fallback_2?: string;
  };
  red_line: string;
  escalation_trigger: string;
  meta: {
    approved_by: string;
    pending_evolve: boolean;
    version: number;
  };
}

type ApproveMode = "select" | "create" | null;

export default function LawyerDashboard() {
  const { escalations, approveEscalation, rejectEscalation, linkEscalationToClause } = useAuth();
  const [playbookRules, setPlaybookRules] = useState<PlaybookRule[]>([]);
  const [loadingRuleId, setLoadingRuleId] = useState<string | null>(null);
  const [generatingRuleId, setGeneratingRuleId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    id: string;
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [approveModes, setApproveModes] = useState<Record<string, ApproveMode>>({});
  const [selectedClauseIds, setSelectedClauseIds] = useState<Record<string, string>>({});
  const [newRuleForms, setNewRuleForms] = useState<Record<string, any>>({});
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiModalTicketId, setAiModalTicketId] = useState<string | null>(null);
  const [aiModalDefaultPrompt, setAiModalDefaultPrompt] = useState("");
  const [aiModalClauseId, setAiModalClauseId] = useState("");

  const loadPlaybook = async () => {
    try {
      const res = await fetch("/api/playbook");
      if (res.ok) {
        const data = await res.json();
        setPlaybookRules(Array.isArray(data) ? data : []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadPlaybook();
  }, []);

  const findRule = (clauseId?: string) => {
    if (!clauseId) return undefined;
    return playbookRules.find((r) => r.clause_id === clauseId);
  };

  const getNextClauseId = () => {
    const nums = playbookRules
      .map((r) => {
        const m = r.clause_id.match(/clause_(\d+)(?:_(\d+))?/);
        if (!m) return 0;
        return parseInt(m[1]) * 100 + (m[2] ? parseInt(m[2]) : 0);
      })
      .filter((n) => !isNaN(n));
    const max = nums.length > 0 ? Math.max(...nums) : 0;
    const next = Math.floor(max / 100) + 1;
    return `clause_${next}`;
  };

  const openAiModal = (ticketId: string) => {
    const ticket = escalations.find((t) => t.id === ticketId);
    if (!ticket) return;
    const clauseId = newRuleForms[ticketId]?.clause_id || getNextClauseId();
    const defaultPrompt = `Based on the escalation:\n\nQuestion: ${ticket.question}\n\nAI Response: ${ticket.aiResponse}\n\nGenerate a new playbook rule with clause_id "${clauseId}".`;
    setAiModalTicketId(ticketId);
    setAiModalClauseId(clauseId);
    setAiModalDefaultPrompt(defaultPrompt);
    setAiModalOpen(true);
  };

  const handleAiGenerated = (data: any) => {
    if (!aiModalTicketId) return;
    setNewRuleForms((prev) => ({
      ...prev,
      [aiModalTicketId]: {
        clause_id: data.clause_id || aiModalClauseId,
        name: data.name || "",
        positions: {
          preferred: data.positions?.preferred || "",
          fallback_1: data.positions?.fallback_1 || "",
          fallback_2: data.positions?.fallback_2 || "",
        },
        red_line: data.red_line || "",
        escalation_trigger: data.escalation_trigger || "",
      },
    }));
    setActionMessage({
      id: aiModalTicketId,
      text: "Rule auto-generated! Review and edit before approving.",
      type: "success",
    });
    setTimeout(() => setActionMessage((prev) => (prev?.id === aiModalTicketId ? null : prev)), 5000);
  };

  const handleApprove = async (ticketId: string) => {
    const ticket = escalations.find((t) => t.id === ticketId);
    if (!ticket) return;

    setLoadingRuleId(ticketId);
    setActionMessage(null);

    try {
      let targetClauseId = ticket.relatedClauseId;
      let rulePayload: PlaybookRule | undefined;

      const mode = approveModes[ticketId];

      if (mode === "select") {
        targetClauseId = selectedClauseIds[ticketId];
        if (!targetClauseId) {
          setActionMessage({ id: ticketId, text: "Please select a playbook rule first.", type: "error" });
          return;
        }
        const existing = findRule(targetClauseId);
        if (existing) {
          rulePayload = {
            ...existing,
            meta: { ...existing.meta, approved_by: "Legal Counsel", pending_evolve: false },
          };
        }
      } else if (mode === "create") {
        const form = newRuleForms[ticketId];
        if (!form?.name || !form?.positions?.preferred || !form?.red_line) {
          setActionMessage({ id: ticketId, text: "Please fill in rule name, preferred position, and red line.", type: "error" });
          return;
        }
        targetClauseId = form.clause_id || getNextClauseId();
        const newClauseId = targetClauseId!;
        rulePayload = {
          clause_id: newClauseId,
          name: form.name,
          positions: {
            preferred: form.positions.preferred,
            fallback_1: form.positions.fallback_1 || "",
            fallback_2: form.positions.fallback_2,
          },
          red_line: form.red_line,
          escalation_trigger: form.escalation_trigger || "",
          meta: {
            approved_by: "Legal Counsel",
            pending_evolve: false,
            version: 1,
          },
        };
      } else {
        // Default mode: use relatedClauseId if present
        if (targetClauseId) {
          const existing = findRule(targetClauseId);
          if (existing) {
            rulePayload = {
              ...existing,
              meta: { ...existing.meta, approved_by: "Legal Counsel", pending_evolve: false },
            };
          } else {
            // Linked clause doesn't exist → require explicit action
            setActionMessage({
              id: ticketId,
              text: "Linked playbook rule not found. Select an existing rule or create a new one.",
              type: "error",
            });
            setApproveModes((prev) => ({ ...prev, [ticketId]: "select" }));
            return;
          }
        } else {
          // No linked clause → require explicit action
          setActionMessage({
            id: ticketId,
            text: "No playbook rule linked. Select an existing rule or create a new one.",
            type: "error",
          });
          setApproveModes((prev) => ({ ...prev, [ticketId]: "select" }));
          return;
        }
      }

      // PATCH the playbook
      if (rulePayload) {
        const res = await fetch("/api/playbook", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify([rulePayload]),
        });

        if (!res.ok) {
          const text = await res.text();
          setActionMessage({
            id: ticketId,
            text: `Playbook update failed: ${text}`,
            type: "error",
          });
          return;
        }

        // If we selected an existing rule, update the escalation's relatedClauseId
        if (mode === "select" && targetClauseId && targetClauseId !== ticket.relatedClauseId) {
          linkEscalationToClause(ticketId, targetClauseId);
        }
      }

      // Mark ticket as approved (this also updates linked query to "approved")
      approveEscalation(ticketId);

      // Refresh playbook rules
      await loadPlaybook();

      // Refresh version history
      window.dispatchEvent(new CustomEvent("playbook-rollback"));

      // Clear mode
      setApproveModes((prev) => ({ ...prev, [ticketId]: null }));

      setActionMessage({
        id: ticketId,
        text: mode === "create"
          ? `Ticket approved and new rule ${targetClauseId} added to playbook.`
          : `Ticket approved and playbook rule updated.`,
        type: "success",
      });
    } catch (err) {
      setActionMessage({
        id: ticketId,
        text: "Approval failed. Please try again.",
        type: "error",
      });
    } finally {
      setLoadingRuleId(null);
      setTimeout(() => setActionMessage((prev) => (prev?.id === ticketId ? null : prev)), 5000);
    }
  };

  const handleReject = (ticketId: string) => {
    rejectEscalation(ticketId);
    setActionMessage({
      id: ticketId,
      text: "Ticket rejected.",
      type: "error",
    });
    setTimeout(() => setActionMessage(null), 4000);
  };

  const pendingCount = escalations.filter((t) => t.status === "pending").length;

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Pending Approvals
          </h2>
          <p className="text-sm text-slate-500">
            Review and approve AI-suggested playbook rule updates
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-sm font-medium border border-amber-200">
          <i className="ri-time-line"></i>
          {pendingCount} Pending
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {escalations.length === 0 && (
            <div className="flex flex-col items-center justify-center h-96 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <i className="ri-check-double-line text-3xl text-slate-400"></i>
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">
                All caught up!
              </h3>
              <p className="text-slate-500">
                No pending approvals at the moment.
              </p>
            </div>
          )}

          {escalations.map((ticket) => {
            const relatedRule = findRule(ticket.relatedClauseId);
            const isActioning = loadingRuleId === ticket.id;
            const mode = approveModes[ticket.id];

            return (
              <div
                key={ticket.id}
                className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
                  ticket.status === "pending"
                    ? "border-slate-200"
                    : ticket.status === "approved"
                    ? "border-green-200"
                    : "border-red-200"
                }`}
              >
                {/* Ticket Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {ticket.id}
                      </span>
                      <span className="text-xs text-slate-400">{ticket.date}</span>
                      {ticket.status === "approved" && (
                        <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full border border-green-200">
                          Approved
                        </span>
                      )}
                      {ticket.status === "rejected" && (
                        <span className="text-xs font-medium text-red-700 bg-red-50 px-2 py-1 rounded-full border border-red-200">
                          Rejected
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {ticket.question}
                    </h3>
                  </div>
                </div>

                {/* AI Response */}
                <div className="px-6 py-4 bg-slate-50/50">
                  <div className="flex items-center gap-2 mb-3">
                    <i className="ri-sparkling-line text-siemens"></i>
                    <span className="text-sm font-semibold text-slate-700">
                      AI Response
                    </span>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-4">
                    <FormattedText text={ticket.aiResponse} />
                  </div>
                </div>

                {/* Related Playbook Rule */}
                {relatedRule && (
                  <div className="px-6 py-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 mb-3">
                      <i className="ri-book-open-line text-siemens"></i>
                      <span className="text-sm font-semibold text-slate-700">
                        Related Playbook Rule
                      </span>
                      <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {relatedRule.clause_id}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-white rounded-lg border border-slate-200 p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-2 h-2 rounded-full bg-siemens"></div>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                            Standard Position
                          </span>
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {relatedRule.positions.preferred}
                        </p>
                      </div>

                      <div className="bg-white rounded-lg border border-slate-200 p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                            Fallback
                          </span>
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {relatedRule.positions.fallback_1}
                        </p>
                      </div>

                      <div className="bg-white rounded-lg border border-slate-200 p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-2 h-2 rounded-full bg-red-500"></div>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                            Red Line
                          </span>
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {relatedRule.red_line}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <i className="ri-git-commit-line"></i>
                        Version {relatedRule.meta.version}
                      </span>
                      <span className="flex items-center gap-1">
                        <i className="ri-user-line"></i>
                        Approved by: {relatedRule.meta.approved_by || "—"}
                      </span>
                      <span className="flex items-center gap-1">
                        <i className="ri-flashlight-line"></i>
                        Pending evolve: {relatedRule.meta.pending_evolve ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Rule Selection / Creation UI */}
                {ticket.status === "pending" && mode && (
                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                    {mode === "select" && (
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-slate-700">
                          Select an existing playbook rule to link:
                        </label>
                        <select
                          value={selectedClauseIds[ticket.id] || ""}
                          onChange={(e) =>
                            setSelectedClauseIds((prev) => ({
                              ...prev,
                              [ticket.id]: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                        >
                          <option value="">-- Choose a rule --</option>
                          {playbookRules.map((rule) => (
                            <option key={rule.clause_id} value={rule.clause_id}>
                              {rule.clause_id}: {rule.name}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setApproveModes((prev) => ({ ...prev, [ticket.id]: "create" }))}
                            className="text-xs text-siemens hover:underline"
                          >
                            + Or create a new rule instead
                          </button>
                          <button
                            onClick={() => {
                              setApproveModes((prev) => ({ ...prev, [ticket.id]: null }));
                              setSelectedClauseIds((prev) => {
                                const copy = { ...prev };
                                delete copy[ticket.id];
                                return copy;
                              });
                            }}
                            className="text-xs text-slate-400 hover:text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    {mode === "create" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-semibold text-slate-700">
                            Create a new playbook rule:
                          </label>
                          <button
                            onClick={() => openAiModal(ticket.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-siemens-pale text-siemens-dark text-xs font-medium hover:bg-siemens/10 transition-colors"
                          >
                            <i className="ri-sparkling-line"></i>
                            Auto-generate with AI
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Clause ID (auto-generated if empty)"
                            value={newRuleForms[ticket.id]?.clause_id || ""}
                            onChange={(e) =>
                              setNewRuleForms((prev) => ({
                                ...prev,
                                [ticket.id]: { ...prev[ticket.id], clause_id: e.target.value },
                              }))
                            }
                            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                          />
                          <input
                            type="text"
                            placeholder="Rule name *"
                            value={newRuleForms[ticket.id]?.name || ""}
                            onChange={(e) =>
                              setNewRuleForms((prev) => ({
                                ...prev,
                                [ticket.id]: { ...prev[ticket.id], name: e.target.value },
                              }))
                            }
                            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                          />
                        </div>
                        <textarea
                          placeholder="Preferred position *"
                          value={newRuleForms[ticket.id]?.positions?.preferred || ""}
                          onChange={(e) =>
                            setNewRuleForms((prev) => ({
                              ...prev,
                              [ticket.id]: {
                                ...prev[ticket.id],
                                positions: { ...prev[ticket.id]?.positions, preferred: e.target.value },
                              },
                            }))
                          }
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                        />
                        <textarea
                          placeholder="Fallback position"
                          value={newRuleForms[ticket.id]?.positions?.fallback_1 || ""}
                          onChange={(e) =>
                            setNewRuleForms((prev) => ({
                              ...prev,
                              [ticket.id]: {
                                ...prev[ticket.id],
                                positions: { ...prev[ticket.id]?.positions, fallback_1: e.target.value },
                              },
                            }))
                          }
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                        />
                        <textarea
                          placeholder="Fallback 2 (optional)"
                          value={newRuleForms[ticket.id]?.positions?.fallback_2 || ""}
                          onChange={(e) =>
                            setNewRuleForms((prev) => ({
                              ...prev,
                              [ticket.id]: {
                                ...prev[ticket.id],
                                positions: { ...prev[ticket.id]?.positions, fallback_2: e.target.value },
                              },
                            }))
                          }
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                        />
                        <textarea
                          placeholder="Red line *"
                          value={newRuleForms[ticket.id]?.red_line || ""}
                          onChange={(e) =>
                            setNewRuleForms((prev) => ({
                              ...prev,
                              [ticket.id]: { ...prev[ticket.id], red_line: e.target.value },
                            }))
                          }
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                        />
                        <textarea
                          placeholder="Escalation trigger"
                          value={newRuleForms[ticket.id]?.escalation_trigger || ""}
                          onChange={(e) =>
                            setNewRuleForms((prev) => ({
                              ...prev,
                              [ticket.id]: { ...prev[ticket.id], escalation_trigger: e.target.value },
                            }))
                          }
                          rows={2}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setApproveModes((prev) => ({ ...prev, [ticket.id]: "select" }))}
                            className="text-xs text-siemens hover:underline"
                          >
                            ← Back to existing rules
                          </button>
                          <button
                            onClick={() => {
                              setApproveModes((prev) => ({ ...prev, [ticket.id]: null }));
                              setNewRuleForms((prev) => {
                                const copy = { ...prev };
                                delete copy[ticket.id];
                                return copy;
                              });
                            }}
                            className="text-xs text-slate-400 hover:text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Action feedback */}
                {actionMessage?.id === ticket.id && (
                  <div
                    className={`px-6 py-3 border-t ${
                      actionMessage.type === "success"
                        ? "bg-green-50 border-green-200 text-green-700"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    <p className="text-sm font-medium flex items-center gap-2">
                      <i
                        className={
                          actionMessage.type === "success"
                            ? "ri-check-line"
                            : "ri-error-warning-line"
                        }
                      ></i>
                      {actionMessage.text}
                    </p>
                  </div>
                )}

                {/* Actions */}
                {ticket.status === "pending" && (
                  <div className="px-6 py-4 border-t border-slate-100 flex items-center gap-3">
                    <button
                      onClick={() => handleApprove(ticket.id)}
                      disabled={isActioning}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-siemens text-white text-sm font-medium hover:bg-siemens-dark transition-colors shadow-sm disabled:opacity-50"
                    >
                      {isActioning ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <i className="ri-check-line"></i>
                      )}
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(ticket.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                    >
                      <i className="ri-close-line"></i>
                      Reject
                    </button>
                    {!mode && (
                      <button
                        onClick={() => setApproveModes((prev) => ({ ...prev, [ticket.id]: "select" }))}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors"
                      >
                        <i className="ri-git-merge-line"></i>
                        Link Rule
                      </button>
                    )}
                  </div>
                )}

                {ticket.status !== "pending" && !actionMessage && (
                  <div className="px-6 py-4 border-t border-slate-100">
                    <p
                      className={`text-sm font-medium ${
                        ticket.status === "approved"
                          ? "text-green-700"
                          : "text-red-700"
                      }`}
                    >
                      <i
                        className={`mr-1 ${
                          ticket.status === "approved"
                            ? "ri-check-line"
                            : "ri-close-line"
                        }`}
                      ></i>
                      This ticket has been {ticket.status}.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <AIGeneratePromptModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onGenerated={handleAiGenerated}
        defaultPrompt={aiModalDefaultPrompt}
        clauseId={aiModalClauseId}
      />
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../app/context/AuthContext";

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

export default function LawyerDashboard() {
  const { escalations, approveEscalation, rejectEscalation } = useAuth();
  const [playbookRules, setPlaybookRules] = useState<PlaybookRule[]>([]);
  const [loadingRuleId, setLoadingRuleId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    id: string;
    text: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/playbook");
        if (res.ok) {
          const data = await res.json();
          setPlaybookRules(Array.isArray(data) ? data : []);
        }
      } catch {
        // ignore
      }
    }
    load();
  }, []);

  const findRule = (clauseId?: string) => {
    if (!clauseId) return undefined;
    return playbookRules.find((r) => r.clause_id === clauseId);
  };

  const handleApprove = async (ticketId: string, relatedClauseId?: string) => {
    setLoadingRuleId(ticketId);
    try {
      // 1. Mark ticket as approved
      approveEscalation(ticketId);

      // 2. If related clause exists, PATCH the playbook
      if (relatedClauseId) {
        const rule = findRule(relatedClauseId);
        if (rule) {
          const updatedRule = {
            ...rule,
            meta: {
              ...rule.meta,
              approved_by: "Legal Counsel",
              pending_evolve: false,
            },
          };

          const res = await fetch("/api/playbook", {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify([updatedRule]),
          });

          if (!res.ok) {
            const text = await res.text();
            setActionMessage({
              id: ticketId,
              text: `Ticket approved, but playbook update failed: ${text}`,
              type: "error",
            });
            return;
          }
        }
      }

      setActionMessage({
        id: ticketId,
        text: relatedClauseId
          ? "Ticket approved and playbook rule updated."
          : "Ticket approved.",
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
      setTimeout(() => setActionMessage(null), 4000);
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
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {ticket.aiResponse.split("**").map((part, i) =>
                        i % 2 === 1 ? (
                          <strong key={i} className="font-semibold">
                            {part}
                          </strong>
                        ) : (
                          part
                        )
                      )}
                    </p>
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
                      onClick={() => handleApprove(ticket.id, ticket.relatedClauseId)}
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
    </div>
  );
}

"use client";

import { useState } from "react";

interface ApprovalTicket {
  id: string;
  userQuestion: string;
  askedBy: string;
  date: string;
  currentRule: {
    standardPosition: string;
    fallback: string;
    redLine: string;
  };
  aiSuggestion: {
    standardPosition: string;
    fallback: string;
    redLine: string;
  };
  status: "pending" | "approved" | "rejected";
}

const INITIAL_TICKETS: ApprovalTicket[] = [
  {
    id: "LB-2049",
    userQuestion:
      "Customer is pushing for unlimited liability for data breaches. What is our red line?",
    askedBy: "Thomas M. — Procurement",
    date: "Today, 10:24 AM",
    currentRule: {
      standardPosition:
        "Liability capped at 100% of annual license fees for all claims.",
      fallback:
        "Cap raised to 150% of annual fees, but only for gross negligence.",
      redLine:
        "Never accept unlimited liability. Must escalate to Legal Counsel if customer insists.",
    },
    aiSuggestion: {
      standardPosition:
        "Liability capped at 100% of annual license fees for all claims.",
      fallback:
        "Cap raised to 200% of annual fees, but only for gross negligence and willful misconduct.",
      redLine:
        "Never accept unlimited liability. Must escalate to Legal Counsel if customer insists.",
    },
    status: "pending",
  },
  {
    id: "LB-2048",
    userQuestion:
      "Can we agree to a 24-month notice period for contract termination in Germany?",
    askedBy: "Sarah K. — Sales",
    date: "Yesterday, 4:15 PM",
    currentRule: {
      standardPosition: "6-month notice period for either party.",
      fallback: "9-month notice period for contracts over €250k ARR.",
      redLine: "No notice period exceeding 12 months under any circumstance.",
    },
    aiSuggestion: {
      standardPosition: "6-month notice period for either party.",
      fallback: "12-month notice period for contracts over €500k ARR.",
      redLine: "No notice period exceeding 12 months under any circumstance.",
    },
    status: "pending",
  },
];

function DiffLegend() {
  return (
    <div className="flex items-center gap-4 text-xs">
      <span className="flex items-center gap-1.5">
        <span className="inline-block w-3 h-3 rounded bg-red-100 border border-red-200"></span>
        <span className="text-slate-500">Removed</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block w-3 h-3 rounded bg-green-100 border border-green-200"></span>
        <span className="text-slate-500">Added</span>
      </span>
    </div>
  );
}

function FallbackDiff({ ticket }: { ticket: ApprovalTicket }) {
  if (ticket.id === "LB-2049") {
    return (
      <p className="text-sm leading-relaxed font-mono text-slate-800">
        Cap raised to{" "}
        <span className="bg-red-100 line-through text-red-800 px-1 rounded">
          150%
        </span>{" "}
        <span className="bg-green-100 text-green-800 px-1 rounded">200%</span>{" "}
        of annual fees, but only for gross negligence
        <span className="bg-green-100 text-green-800 px-1 rounded">
          {" "}and willful misconduct
        </span>
        .
      </p>
    );
  }

  if (ticket.id === "LB-2048") {
    return (
      <p className="text-sm leading-relaxed font-mono text-slate-800">
        <span className="bg-red-100 line-through text-red-800 px-1 rounded">
          9-month
        </span>{" "}
        <span className="bg-green-100 text-green-800 px-1 rounded">
          12-month
        </span>{" "}
        notice period for contracts over{" "}
        <span className="bg-red-100 line-through text-red-800 px-1 rounded">
          €250k
        </span>{" "}
        <span className="bg-green-100 text-green-800 px-1 rounded">€500k</span>{" "}
        ARR.
      </p>
    );
  }

  return (
    <p className="text-sm leading-relaxed font-mono text-slate-800">
      {ticket.aiSuggestion.fallback}
    </p>
  );
}

export default function LawyerDashboard() {
  const [tickets, setTickets] = useState<ApprovalTicket[]>(INITIAL_TICKETS);

  const handleApprove = (id: string) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "approved" } : t))
    );
  };

  const handleReject = (id: string) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "rejected" } : t))
    );
  };

  const pendingCount = tickets.filter((t) => t.status === "pending").length;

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
          {tickets.length === 0 && (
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

          {tickets.map((ticket) => (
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
                    {ticket.userQuestion}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    <i className="ri-user-line mr-1"></i>
                    Asked by {ticket.askedBy}
                  </p>
                </div>
              </div>

              {/* AI Suggestion Summary */}
              <div className="px-6 py-4 bg-slate-50/50">
                <div className="flex items-center gap-2 mb-3">
                  <i className="ri-sparkling-line text-siemens"></i>
                  <span className="text-sm font-semibold text-slate-700">
                    AI-Suggested Playbook Update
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
                      {ticket.aiSuggestion.standardPosition}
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
                      {ticket.aiSuggestion.fallback}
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
                      {ticket.aiSuggestion.redLine}
                    </p>
                  </div>
                </div>
              </div>

              {/* Detailed Text Comparison — Diff Viewer */}
              {ticket.status === "pending" && (
                <div className="px-6 py-4 border-t border-slate-100 bg-white">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <i className="ri-git-pull-request-line text-siemens"></i>
                      <span className="text-sm font-semibold text-slate-700">
                        Detailed Text Comparison
                      </span>
                      <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                        Fallback
                      </span>
                    </div>
                    <DiffLegend />
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                    {/* Before */}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                          Current
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed font-mono text-slate-500">
                        {ticket.currentRule.fallback}
                      </p>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-200"></div>

                    {/* After with inline diff */}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-siemens uppercase tracking-wide">
                          Proposed
                        </span>
                      </div>
                      <FallbackDiff ticket={ticket} />
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              {ticket.status === "pending" && (
                <div className="px-6 py-4 border-t border-slate-100 flex items-center gap-3">
                  <button
                    onClick={() => handleApprove(ticket.id)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-siemens text-white text-sm font-medium hover:bg-siemens-dark transition-colors shadow-sm"
                  >
                    <i className="ri-check-line"></i>
                    Approve to Playbook
                  </button>
                  <button
                    onClick={() => handleReject(ticket.id)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                  >
                    <i className="ri-close-line"></i>
                    Reject
                  </button>
                  <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-slate-500 text-sm font-medium hover:bg-slate-50 transition-colors ml-auto">
                    <i className="ri-edit-line"></i>
                    Edit Suggestion
                  </button>
                </div>
              )}

              {ticket.status !== "pending" && (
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
          ))}
        </div>
      </div>
    </div>
  );
}

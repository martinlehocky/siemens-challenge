"use client";

import { useState } from "react";

interface PastQuery {
  id: string;
  date: string;
  question: string;
  ruleId: string;
  ruleTitle: string;
  status: "resolved" | "escalated";
  aiResponse: string;
  askedBy: string;
}

const MOCK_QUERIES: PastQuery[] = [
  {
    id: "Q-1042",
    date: "Today, 10:24 AM",
    question: "What is the liability cap for software license agreements in EMEA?",
    ruleId: "4.2",
    ruleTitle: "Liability & Indemnification (EMEA)",
    status: "resolved",
    aiResponse:
      "According to Playbook Rule 4.2, liability is capped at 100% of annual license fees (Standard Position). Fallback: 200% for gross negligence. Red Line: Never accept unlimited liability.",
    askedBy: "Thomas M. — Procurement",
  },
  {
    id: "Q-1041",
    date: "Yesterday, 4:15 PM",
    question: "Can we agree to a 24-month notice period for contract termination in Germany?",
    ruleId: "5.1",
    ruleTitle: "Termination & Exit (Germany)",
    status: "escalated",
    aiResponse:
      "Standard Position: 6-month notice period. Fallback: 12 months for contracts over €500k ARR. Red Line: No notice period exceeding 12 months. This query was escalated to Legal Counsel because the customer insisted on 24 months.",
    askedBy: "Sarah K. — Sales",
  },
  {
    id: "Q-1040",
    date: "Yesterday, 11:30 AM",
    question: "What is our standard payment term for SaaS contracts?",
    ruleId: "3.1",
    ruleTitle: "Payment Terms (Global)",
    status: "resolved",
    aiResponse:
      "Standard Position: Net 30 days. Fallback: Net 45 days for strategic accounts. Red Line: Never agree to payment terms exceeding 60 days.",
    askedBy: "Michael B. — Finance",
  },
  {
    id: "Q-1039",
    date: "Apr 23, 2:45 PM",
    question: "Can we accept customer-owned IP in our SaaS platform?",
    ruleId: "6.3",
    ruleTitle: "Intellectual Property & Licensing",
    status: "resolved",
    aiResponse:
      "Standard Position: Customer retains ownership of their data. Siemens retains ownership of the platform and all derivative works. Fallback: Joint ownership only for custom developments with separate SOW. Red Line: Never transfer platform IP to customer.",
    askedBy: "Lisa H. — Product",
  },
  {
    id: "Q-1038",
    date: "Apr 22, 9:20 AM",
    question: "Customer wants us to store data in China. Is this compliant?",
    ruleId: "7.2",
    ruleTitle: "Data Localization & GDPR",
    status: "escalated",
    aiResponse:
      "Standard Position: All EMEA customer data stored in EU-based data centers (Frankfurt, Dublin). Fallback: With explicit consent and DPA amendment, data may be processed in approved third countries. Red Line: No data storage in non-approved jurisdictions without Legal and Compliance sign-off.",
    askedBy: "David R. — IT Security",
  },
  {
    id: "Q-1037",
    date: "Apr 21, 3:10 PM",
    question: "What is our warranty period for hardware components?",
    ruleId: "8.1",
    ruleTitle: "Warranty & Support (Hardware)",
    status: "resolved",
    aiResponse:
      "Standard Position: 12-month warranty from delivery date. Fallback: 24 months for strategic accounts with >€1M annual spend. Red Line: No warranty period exceeding 36 months.",
    askedBy: "Anna P. — Operations",
  },
];

export default function PastQueries() {
  const [queries] = useState<PastQuery[]>(MOCK_QUERIES);
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<"all" | "resolved" | "escalated">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredQueries = queries.filter((q) => {
    const matchesSearch =
      q.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.ruleTitle.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === "all" || q.status === filter;
    return matchesSearch && matchesFilter;
  });

  const resolvedCount = queries.filter((q) => q.status === "resolved").length;
  const escalatedCount = queries.filter((q) => q.status === "escalated").length;

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Past Queries</h2>
          <p className="text-sm text-slate-500">
            Browse previous questions and AI responses
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-green-700 bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
            {resolvedCount} Resolved
          </span>
          <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            {escalatedCount} Escalated
          </span>
        </div>
      </header>

      {/* Filters */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-4 flex-shrink-0">
        <div className="relative flex-1 max-w-md">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search questions, rules, or keywords..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          {(["all", "resolved", "escalated"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === f
                  ? "bg-siemens text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f === "all" ? "All" : f === "resolved" ? "Resolved" : "Escalated"}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-3">
          {filteredQueries.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <i className="ri-search-line text-xl text-slate-400"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                No queries found
              </h3>
              <p className="text-sm text-slate-500">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          )}

          {filteredQueries.map((query) => (
            <div
              key={query.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <button
                onClick={() =>
                  setExpandedId(expandedId === query.id ? null : query.id)
                }
                className="w-full px-5 py-4 flex items-start gap-4 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="flex-shrink-0 mt-0.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      query.status === "resolved"
                        ? "bg-green-50"
                        : "bg-amber-50"
                    }`}
                  >
                    <i
                      className={`${
                        query.status === "resolved"
                          ? "ri-check-line text-green-600"
                          : "ri-arrow-up-line text-amber-600"
                      } text-sm`}
                    ></i>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {query.id}
                    </span>
                    <span className="text-xs text-slate-400">{query.date}</span>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                        query.status === "resolved"
                          ? "text-green-700 bg-green-50 border-green-200"
                          : "text-amber-700 bg-amber-50 border-amber-200"
                      }`}
                    >
                      {query.status === "resolved" ? "Resolved" : "Escalated"}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug mb-1">
                    {query.question}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <i className="ri-book-open-line"></i>
                      Rule {query.ruleId}: {query.ruleTitle}
                    </span>
                    <span className="flex items-center gap-1">
                      <i className="ri-user-line"></i>
                      {query.askedBy}
                    </span>
                  </div>
                </div>
                <div className="flex-shrink-0 mt-1">
                  <i
                    className={`ri-arrow-down-s-line text-slate-400 transition-transform ${
                      expandedId === query.id ? "rotate-180" : ""
                    }`}
                  ></i>
                </div>
              </button>

              {expandedId === query.id && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 bg-slate-50/50">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-siemens-pale flex items-center justify-center mt-0.5">
                      <i className="ri-sparkling-line text-siemens text-sm"></i>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                        AI Response
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {query.aiResponse}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";

type Category = "all" | "liability" | "termination" | "payment" | "ip" | "data" | "warranty";

interface PlaybookRule {
  id: string;
  title: string;
  category: Category;
  categoryLabel: string;
  description: string;
  standardPosition: string;
  fallback: string;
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

const MOCK_RULES: PlaybookRule[] = [
  {
    id: "4.2",
    title: "Liability & Indemnification (EMEA)",
    category: "liability",
    categoryLabel: "Liability",
    description:
      "Defines liability caps and indemnification obligations for software license agreements in the EMEA region.",
    standardPosition:
      "Liability is capped at 100% of the annual license fees for all claims.",
    fallback:
      "Cap raised to 200% of annual fees, but only for gross negligence and willful misconduct.",
    redLine:
      "Never accept unlimited liability. Any request for uncapped liability must be escalated to Legal Counsel for approval.",
    lastUpdated: "Apr 20, 2026",
  },
  {
    id: "5.1",
    title: "Termination & Exit (Germany)",
    category: "termination",
    categoryLabel: "Termination",
    description:
      "Governs notice periods, termination for convenience, and exit obligations for German contracts.",
    standardPosition: "6-month notice period for either party.",
    fallback: "12-month notice period for contracts over €500k ARR.",
    redLine: "No notice period exceeding 12 months under any circumstance.",
    lastUpdated: "Apr 18, 2026",
  },
  {
    id: "3.1",
    title: "Payment Terms (Global)",
    category: "payment",
    categoryLabel: "Payment",
    description:
      "Standard payment terms, invoicing schedules, and late payment penalties for all global contracts.",
    standardPosition: "Net 30 days from invoice date.",
    fallback: "Net 45 days for strategic accounts with >€250k ARR.",
    redLine: "Never agree to payment terms exceeding 60 days.",
    lastUpdated: "Apr 15, 2026",
  },
  {
    id: "6.3",
    title: "Intellectual Property & Licensing",
    category: "ip",
    categoryLabel: "IP & Licensing",
    description:
      "Ownership, licensing rights, and IP indemnification for customer data and Siemens platforms.",
    standardPosition:
      "Customer retains ownership of their data. Siemens retains ownership of the platform and all derivative works.",
    fallback:
      "Joint ownership only for custom developments with a separate Statement of Work.",
    redLine: "Never transfer platform IP or source code to the customer.",
    lastUpdated: "Apr 12, 2026",
  },
  {
    id: "7.2",
    title: "Data Localization & GDPR",
    category: "data",
    categoryLabel: "Data Protection",
    description:
      "Data residency requirements, GDPR compliance, and cross-border data transfer rules.",
    standardPosition:
      "All EMEA customer data stored in EU-based data centers (Frankfurt, Dublin).",
    fallback:
      "With explicit consent and DPA amendment, data may be processed in approved third countries.",
    redLine:
      "No data storage in non-approved jurisdictions without Legal and Compliance sign-off.",
    lastUpdated: "Apr 10, 2026",
  },
  {
    id: "8.1",
    title: "Warranty & Support (Hardware)",
    category: "warranty",
    categoryLabel: "Warranty",
    description:
      "Warranty periods, support SLAs, and maintenance obligations for hardware components.",
    standardPosition: "12-month warranty from delivery date.",
    fallback: "24 months for strategic accounts with >€1M annual spend.",
    redLine: "No warranty period exceeding 36 months.",
    lastUpdated: "Apr 8, 2026",
  },
  {
    id: "4.1",
    title: "Liability & Indemnification (Americas)",
    category: "liability",
    categoryLabel: "Liability",
    description:
      "Liability caps and indemnification for Americas region, including carve-outs for IP infringement.",
    standardPosition:
      "Liability capped at 100% of annual fees. IP indemnification capped at 200%.",
    fallback:
      "Consequential damages excluded. Direct damages capped at fees paid in preceding 12 months.",
    redLine:
      "No unlimited liability. No indemnification for open-source components.",
    lastUpdated: "Apr 5, 2026",
  },
  {
    id: "5.2",
    title: "Termination for Cause",
    category: "termination",
    categoryLabel: "Termination",
    description:
      "Grounds for immediate termination including material breach, insolvency, and force majeure.",
    standardPosition:
      "30-day cure period for material breach before termination.",
    fallback: "15-day cure period for payment breaches only.",
    redLine: "No cure period for IP infringement or confidentiality breaches.",
    lastUpdated: "Apr 3, 2026",
  },
];

export default function PlaybookRules() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredRules = MOCK_RULES.filter((rule) => {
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
          {MOCK_RULES.length} rules in library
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
          {filteredRules.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <i className="ri-search-line text-xl text-slate-400"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                No rules found
              </h3>
              <p className="text-sm text-slate-500">
                Try adjusting your search or filter criteria.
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
                          Fallback
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 pl-4 leading-relaxed">
                        {rule.fallback}
                      </p>
                    </div>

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

"use client";

import HistoryNode, { type HistoryNodeData } from "./HistoryNode";

const HISTORY_ITEMS: HistoryNodeData[] = [
  {
    version: "v1.0",
    date: "Apr 15, 2026",
    author: "System Generated",
    summary:
      "Initial Excel Playbook Upload — baseline legal positions extracted from legacy spreadsheet.",
    isActive: false,
  },
  {
    version: "v1.1",
    date: "Apr 20, 2026",
    author: "Approved by A. Müller",
    summary:
      "Added GDPR Data Processing Fallbacks in response to updated Schrems II guidance.",
    isActive: false,
  },
  {
    version: "v1.2",
    date: "Apr 24, 2026",
    author: "Approved by J. Doe",
    summary:
      "Relaxed Non-Compete Temporal Overlap following BGH I ZR 204/24 ruling.",
    isActive: false,
  },
  {
    version: "v1.3",
    date: "May 2, 2026",
    author: "Approved by S. Weber",
    summary:
      "Tightened IP Indemnification Cap to 200% of annual fees for software license agreements.",
    isActive: false,
  },
  {
    version: "v1.4",
    date: "May 8, 2026",
    author: "Approved by J. Doe",
    summary:
      "Added AI/ML Training Data Clause — customer data may not be used for model training without explicit opt-in.",
    isActive: true,
  },
];

export default function PlaybookHistory() {
  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Version History
          </h2>
          <p className="text-sm text-slate-500">
            Track playbook evolution and revert to previous versions
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-siemens/20 bg-siemens-pale px-3 py-1.5 text-sm font-medium text-siemens-dark">
          <i className="ri-git-branch-line"></i>
          {HISTORY_ITEMS.length} Versions
        </div>
      </header>

      <main className="flex-1 overflow-auto p-6">
        <div className="min-w-[980px]">
          <div className="relative flex items-start gap-8 pt-8">
            <div className="absolute left-10 right-10 top-[5.25rem] h-0.5 bg-slate-200" />
            {HISTORY_ITEMS.map((item, index) => (
              <div key={item.version} className="relative flex w-80 shrink-0 flex-col items-center">
                <div
                  className={`z-10 mb-6 flex h-10 w-10 items-center justify-center rounded-full border-4 bg-white ${
                    item.isActive
                      ? "border-siemens text-siemens"
                      : "border-slate-300 text-slate-400"
                  }`}
                >
                  <i className={item.isActive ? "ri-checkbox-circle-fill" : "ri-circle-line"} />
                </div>
                <HistoryNode data={item} canRevert={index < HISTORY_ITEMS.length - 1} />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

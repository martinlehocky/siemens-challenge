"use client";

export interface HistoryNodeData {
  version: string;
  date: string;
  author: string;
  summary: string;
  isActive: boolean;
}

interface HistoryNodeProps {
  data: HistoryNodeData;
  canRevert: boolean;
}

export default function HistoryNode({ data, canRevert }: HistoryNodeProps) {
  const handleRevert = () => {
    alert(`Reverted to ${data.version} — mock action (no backend)`);
  };

  return (
    <div
      className={`w-80 rounded-lg bg-white shadow-sm transition-all ${
        data.isActive
          ? "border-2 border-siemens border-l-4 border-l-siemens ring-2 ring-siemens/20"
          : "border border-slate-200 border-l-4 border-l-slate-300"
      }`}
    >
      <div className="p-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="rounded bg-siemens-pale px-2.5 py-1 font-mono text-xs font-bold text-siemens-dark">
            {data.version}
          </span>
          {data.isActive && (
            <span className="flex items-center gap-1 text-xs font-medium text-siemens">
              <i className="ri-checkbox-circle-fill"></i>
              Active
            </span>
          )}
        </div>

        <p className="mb-3 text-xs text-slate-500">
          {data.date} • {data.author}
        </p>

        <p className="mb-4 text-sm leading-relaxed text-slate-700">
          {data.summary}
        </p>

        {canRevert && (
          <button
            onClick={handleRevert}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-siemens"
          >
            <i className="ri-arrow-go-back-line"></i>
            Revert to this version
          </button>
        )}
      </div>
    </div>
  );
}

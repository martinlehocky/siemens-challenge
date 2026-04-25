"use client";

export interface HistoryNodeData {
  id: string;
  clauseId: string;
  clauseName: string;
  version: string;
  versionNumber: number;
  date: string;
  timestampLabel: string;
  author: string;
  action: string;
  summary: string;
  isActive: boolean;
  isCurrent: boolean;
  snapshot: Record<string, unknown>;
}

interface HistoryNodeProps {
  data: HistoryNodeData;
  canRevert: boolean;
  isReverting?: boolean;
  onViewOverview: (data: HistoryNodeData) => void;
  onRevert: (data: HistoryNodeData) => void;
}

export default function HistoryNode({
  data,
  canRevert,
  isReverting = false,
  onViewOverview,
  onRevert,
}: HistoryNodeProps) {
  const showActionBadge = data.action === "restore";

  return (
    <div
      className={`w-full rounded-lg bg-white shadow-sm transition-all ${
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
          {showActionBadge && (
            <span className="flex items-center gap-1 text-xs font-medium text-siemens">
              <i className="ri-checkbox-circle-fill"></i>
              restore
            </span>
          )}
        </div>

        <p className="mb-1 text-sm font-semibold text-slate-900">
          {data.clauseName}
        </p>
        <p className="mb-1 flex items-center gap-1.5 text-xs text-slate-500">
          <i className="ri-time-line"></i>
          {data.timestampLabel}: {data.date}
        </p>
        <p className="mb-3 text-xs text-slate-500">
          {data.author}
        </p>

        <p className="mb-4 text-sm leading-relaxed text-slate-700">
          {data.summary}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={() => onViewOverview(data)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-siemens"
          >
            <i className="ri-file-list-3-line"></i>
            View overview
          </button>

          {canRevert && (
            <button
              type="button"
              onClick={() => onRevert(data)}
              disabled={isReverting}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-siemens disabled:cursor-not-allowed disabled:opacity-60"
            >
              <i className={isReverting ? "ri-loader-4-line animate-spin" : "ri-arrow-go-back-line"}></i>
              {isReverting ? "Restoring..." : "Restore this version"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

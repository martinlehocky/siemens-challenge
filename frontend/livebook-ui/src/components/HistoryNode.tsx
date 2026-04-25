"use client";

import { useState } from "react";
import { Handle, Position } from "@xyflow/react";

interface HistoryNodeData {
  version: string;
  date: string;
  author: string;
  summary: string;
  isActive: boolean;
  toHash: string;
}

interface HistoryNodeProps {
  data: HistoryNodeData;
}

export default function HistoryNode({ data }: HistoryNodeProps) {
  const [isReverting, setIsReverting] = useState(false);
  const [revertError, setRevertError] = useState("");

  const handleRevert = async () => {
    if (isReverting || data.isActive) return;
    setIsReverting(true);
    setRevertError("");

    try {
      const res = await fetch("/api/playbook/rollback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hash: data.toHash }),
      });

      if (!res.ok) {
        const text = await res.text();
        setRevertError(text || `Rollback failed (${res.status})`);
        return;
      }

      // Notify parent to refresh
      window.dispatchEvent(new CustomEvent("playbook-rollback"));
    } catch (err) {
      setRevertError(err instanceof Error ? err.message : "Network error");
    } finally {
      setIsReverting(false);
    }
  };

  return (
    <div
      className={`w-80 bg-white rounded-xl shadow-sm transition-all ${
        data.isActive
          ? "border-2 border-siemens ring-2 ring-siemens/20 border-l-4 border-l-siemens"
          : "border border-slate-200 border-l-4 border-l-slate-300"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-slate-300 !w-2 !h-2"
      />

      <div className="p-5">
        {/* Header: Version Badge + Active Indicator */}
        <div className="flex items-center justify-between mb-2">
          <span className="bg-siemens-pale text-siemens-dark font-mono font-bold text-xs px-2.5 py-1 rounded">
            {data.version}
          </span>
          {data.isActive && (
            <span className="flex items-center gap-1 text-xs font-medium text-siemens">
              <i className="ri-checkbox-circle-fill"></i>
              Active
            </span>
          )}
        </div>

        {/* Date & Author */}
        <p className="text-xs text-slate-500 mb-3">
          {data.date} • {data.author}
        </p>

        {/* Change Summary */}
        <p className="text-sm text-slate-700 leading-relaxed mb-4">
          {data.summary}
        </p>

        {/* Revert Button */}
        {!data.isActive && (
          <div className="space-y-2">
            <button
              onClick={handleRevert}
              disabled={isReverting}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-siemens transition-colors disabled:opacity-50"
            >
              {isReverting ? (
                <div className="w-3 h-3 border-2 border-slate-300 border-t-siemens rounded-full animate-spin"></div>
              ) : (
                <i className="ri-arrow-go-back-line"></i>
              )}
              {isReverting ? "Reverting..." : "Revert to this version"}
            </button>
            {revertError && (
              <p className="text-xs text-red-600">{revertError}</p>
            )}
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!bg-slate-300 !w-2 !h-2"
      />
    </div>
  );
}

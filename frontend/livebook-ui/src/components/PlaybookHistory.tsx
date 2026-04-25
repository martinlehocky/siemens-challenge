"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  type Node,
  type Edge,
  type NodeTypes,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import HistoryNode from "./HistoryNode";

const nodeTypes: NodeTypes = {
  historyNode: HistoryNode,
};

interface HistoryEntry {
  timestamp: string;
  operation: string;
  fromHash: string;
  toHash: string;
}

function parseHistoryLog(log: string): HistoryEntry[] {
  const lines = log.trim().split("\n").filter(Boolean);
  const entries: HistoryEntry[] = [];
  for (const line of lines) {
    const match = line.match(
      /^\[(.+?)\]\s+op=(\w+)\s+from=([a-f0-9]+)\s+to=([a-f0-9]+)$/
    );
    if (match) {
      entries.push({
        timestamp: match[1],
        operation: match[2],
        fromHash: match[3],
        toHash: match[4],
      });
    }
  }
  return entries;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildNodesAndEdges(
  entries: HistoryEntry[],
  currentHash: string
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const version = `v1.${i}`;
    const isActive = entry.toHash === currentHash.trim();

    let author: string;
    let summary: string;

    if (entry.operation === "post") {
      author = "System Generated";
      summary = "Initial playbook upload and JSON extraction from PDF.";
    } else if (entry.operation === "patch") {
      author = "User Edit";
      summary = "Playbook rules updated via patch operation.";
    } else {
      author = "Unknown";
      summary = `Operation: ${entry.operation}`;
    }

    nodes.push({
      id: `n${i + 1}`,
      type: "historyNode",
      position: { x: 60 + i * 420, y: 240 },
      data: {
        version,
        date: formatDate(entry.timestamp),
        author,
        summary,
        isActive,
        toHash: entry.toHash,
      },
    });

    if (i > 0) {
      edges.push({
        id: `e${i}-${i + 1}`,
        source: `n${i}`,
        target: `n${i + 1}`,
        type: "smoothstep",
        animated: true,
        style: {
          stroke: isActive ? "#009999" : "#cbd5e1",
          strokeWidth: 2,
        },
      });
    }
  }

  return { nodes, edges };
}

function PlaybookFlow() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [versionCount, setVersionCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/playbook/history");
        if (!res.ok) {
          const text = await res.text();
          setError(text || `Failed to load history (${res.status})`);
          setNodes([]);
          setEdges([]);
          return;
        }
        const data = await res.json();
        const files = data.files || {};
        const historyLog =
          typeof files["history.log"] === "string"
            ? files["history.log"]
            : "";
        const currentHash =
          typeof files["CURRENT"] === "string" ? files["CURRENT"] : "";

        const entries = parseHistoryLog(historyLog);
        setVersionCount(entries.length);

        if (entries.length === 0) {
          setNodes([]);
          setEdges([]);
          return;
        }

        const { nodes: newNodes, edges: newEdges } = buildNodesAndEdges(
          entries,
          currentHash
        );
        setNodes(newNodes);
        setEdges(newEdges);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
        setNodes([]);
        setEdges([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [setNodes, setEdges, refreshKey]);

  useEffect(() => {
    const handler = () => setRefreshKey((k) => k + 1);
    window.addEventListener("playbook-rollback", handler);
    return () => window.removeEventListener("playbook-rollback", handler);
  }, []);

  const onInit = useCallback((instance: ReactFlowInstance<Node, Edge>) => {
    instance.fitView({ padding: 0.15 });
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-gray-50">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Version History
            </h2>
            <p className="text-sm text-slate-500">
              Track playbook evolution and revert to previous versions
            </p>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 border-3 border-siemens/20 border-t-siemens rounded-full animate-spin mb-3"></div>
            <p className="text-sm text-slate-500">Loading version history...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col h-screen bg-gray-50">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Version History
            </h2>
            <p className="text-sm text-slate-500">
              Track playbook evolution and revert to previous versions
            </p>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mb-3">
              <i className="ri-error-warning-line text-xl text-red-500"></i>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              Failed to load history
            </h3>
            <p className="text-sm text-slate-500 max-w-md">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Version History
          </h2>
          <p className="text-sm text-slate-500">
            Track playbook evolution and revert to previous versions
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-siemens-pale text-siemens-dark text-sm font-medium border border-siemens/20">
          <i className="ri-git-branch-line"></i>
          {versionCount} Versions
        </div>
      </header>

      {/* React Flow Canvas */}
      <div className="flex-1">
        {nodes.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
                <i className="ri-git-branch-line text-xl text-slate-400"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                No version history yet
              </h3>
              <p className="text-sm text-slate-500">
                Upload or patch a playbook to start tracking versions.
              </p>
            </div>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            onInit={onInit}
            defaultViewport={{ x: 0, y: 0, zoom: 0.85 }}
            attributionPosition="bottom-right"
            minZoom={0.4}
            maxZoom={1.2}
            proOptions={{ hideAttribution: true }}
            panOnScroll
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="#e2e8f0"
            />
          </ReactFlow>
        )}
      </div>
    </div>
  );
}

export default function PlaybookHistory() {
  return (
    <ReactFlowProvider>
      <PlaybookFlow />
    </ReactFlowProvider>
  );
}

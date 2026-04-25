"use client";

import { useCallback } from "react";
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

const INITIAL_NODES: Node[] = [
  {
    id: "n1",
    type: "historyNode",
    position: { x: 60, y: 240 },
    data: {
      version: "v1.0",
      date: "Apr 15, 2026",
      author: "System Generated",
      summary:
        "Initial Excel Playbook Upload — baseline legal positions extracted from legacy spreadsheet.",
      isActive: false,
    },
  },
  {
    id: "n2",
    type: "historyNode",
    position: { x: 480, y: 240 },
    data: {
      version: "v1.1",
      date: "Apr 20, 2026",
      author: "Approved by A. Müller",
      summary:
        "Added GDPR Data Processing Fallbacks in response to updated Schrems II guidance.",
      isActive: false,
    },
  },
  {
    id: "n3",
    type: "historyNode",
    position: { x: 900, y: 240 },
    data: {
      version: "v1.2",
      date: "Apr 24, 2026",
      author: "Approved by J. Doe",
      summary:
        "Relaxed Non-Compete Temporal Overlap following BGH I ZR 204/24 ruling.",
      isActive: false,
    },
  },
  {
    id: "n4",
    type: "historyNode",
    position: { x: 1320, y: 240 },
    data: {
      version: "v1.3",
      date: "May 2, 2026",
      author: "Approved by S. Weber",
      summary:
        "Tightened IP Indemnification Cap to 200% of annual fees for software license agreements.",
      isActive: false,
    },
  },
  {
    id: "n5",
    type: "historyNode",
    position: { x: 1740, y: 240 },
    data: {
      version: "v1.4",
      date: "May 8, 2026",
      author: "Approved by J. Doe",
      summary:
        "Added AI/ML Training Data Clause — customer data may not be used for model training without explicit opt-in.",
      isActive: true,
    },
  },
];

const INITIAL_EDGES: Edge[] = [
  {
    id: "e1-2",
    source: "n1",
    target: "n2",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#cbd5e1", strokeWidth: 2 },
  },
  {
    id: "e2-3",
    source: "n2",
    target: "n3",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#cbd5e1", strokeWidth: 2 },
  },
  {
    id: "e3-4",
    source: "n3",
    target: "n4",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#cbd5e1", strokeWidth: 2 },
  },
  {
    id: "e4-5",
    source: "n4",
    target: "n5",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#009999", strokeWidth: 2 },
  },
];

function PlaybookFlow() {
  const [nodes, , onNodesChange] = useNodesState(INITIAL_NODES);
  const [edges, , onEdgesChange] = useEdgesState(INITIAL_EDGES);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    instance.fitView({ padding: 0.15 });
  }, []);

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
          {INITIAL_NODES.length} Versions
        </div>
      </header>

      {/* React Flow Canvas */}
      <div className="flex-1">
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

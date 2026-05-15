"use client";

import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
} from "reactflow";
import { Route } from "lucide-react";
import "reactflow/dist/style.css";

const EMERALD = "#10b981";
const EMERALD_DIM = "#065f46";
const INK_950 = "#020617";
const INK_900 = "#0f172a";

const NODE_WIDTH = 320;
const NODE_X = 160;
const NODE_Y_STEP = 150;

function buildGraph(recommendations: string[]): {
  nodes: Node[];
  edges: Edge[];
} {
  const nodes: Node[] = recommendations.map((text, i) => ({
    id: `rec-${i}`,
    type: "default",
    position: { x: NODE_X, y: i * NODE_Y_STEP },
    sourcePosition: Position.Bottom,
    targetPosition: Position.Top,
    data: {
      label: (
        <div className="text-left">
          <div
            className="text-[10px] uppercase tracking-[0.14em] font-semibold mb-1"
            style={{ color: EMERALD }}
          >
            Step {i + 1}
          </div>
          <div
            className="text-[12px] leading-snug text-emerald-50 whitespace-normal break-words"
            title={text}
          >
            {text}
          </div>
        </div>
      ),
    },
    style: {
      width: NODE_WIDTH,
      padding: "12px 14px",
      background: `linear-gradient(135deg, ${INK_900} 0%, ${INK_950} 100%)`,
      border: `1px solid ${EMERALD}55`,
      borderRadius: 14,
      boxShadow: `0 0 0 1px ${EMERALD}22, 0 8px 28px -10px ${EMERALD}66`,
      color: "#ecfdf5",
    },
  }));

  const edges: Edge[] = recommendations.slice(0, -1).map((_, i) => ({
    id: `e${i}-${i + 1}`,
    source: `rec-${i}`,
    target: `rec-${i + 1}`,
    type: "smoothstep",
    animated: true,
    style: { stroke: EMERALD, strokeWidth: 2 },
  }));

  return { nodes, edges };
}

export function ComplianceRoadmap({
  recommendations,
}: {
  recommendations: string[];
}) {
  const { nodes, edges } = useMemo(
    () => buildGraph(recommendations),
    [recommendations],
  );

  return (
    <div className="rounded-2xl border border-emerald-500/15 bg-ink-900/40 overflow-hidden">
      <header className="flex items-center gap-2 px-5 py-3 border-b border-emerald-500/10 bg-ink-950/40">
        <div className="grid place-items-center w-7 h-7 rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/30">
          <Route className="w-3.5 h-3.5 text-emerald-300" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-emerald-50">
            Compliance Roadmap
          </h3>
          <p className="text-[11px] text-emerald-300/60">
            Sequential remediation path derived from the analysis findings,
            ordered by severity.
          </p>
        </div>
        <span className="text-[11px] text-emerald-400/70 tabular-nums">
          {recommendations.length} step{recommendations.length === 1 ? "" : "s"}
        </span>
      </header>

      {recommendations.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm text-emerald-200/70">
            No remediation steps to plot.
          </p>
          <p className="text-[11px] text-emerald-400/60 mt-1">
            Run an analysis on a document with at least one finding.
          </p>
        </div>
      ) : (
        <div
          style={{ height: "clamp(400px, 60vh, 720px)" }}
          className="bg-ink-950/60"
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodesDraggable
            nodesConnectable={false}
            elementsSelectable
            zoomOnScroll
            panOnDrag
            fitView
            fitViewOptions={{ padding: 0.18 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color={`${EMERALD_DIM}aa`}
            />
            <MiniMap
              maskColor="rgba(2,6,23,0.85)"
              nodeColor={EMERALD}
              nodeStrokeColor={EMERALD}
              nodeBorderRadius={6}
              style={{
                background: INK_950,
                border: `1px solid ${EMERALD}33`,
                borderRadius: 8,
              }}
              pannable
              zoomable
            />
            <Controls
              showInteractive={false}
              style={{
                background: INK_950,
                border: `1px solid ${EMERALD}33`,
                borderRadius: 8,
                color: EMERALD,
              }}
            />
          </ReactFlow>
        </div>
      )}
    </div>
  );
}

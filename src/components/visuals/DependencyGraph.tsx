"use client";

import "reactflow/dist/style.css";
import React, { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
} from "reactflow";
import { useConfig } from "@/lib/config-context";
import type { Scope } from "@/types";

const SCOPE_COLORS: Record<Scope, string> = {
  managed: "#ef4444",
  local: "#f59e0b",
  project: "#3b82f6",
  user: "#8b5cf6",
  defaults: "#6b7280",
};

export function DependencyGraph() {
  const { scopes, loading } = useConfig();

  const { nodes, edges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    if (!scopes) return { nodes, edges };

    let y = 0;
    const gapY = 70;
    const gapX = 220;

    scopes.forEach((s, sIdx) => {
      const scopeId = `scope-${s.scope}`;
      nodes.push({
        id: scopeId,
        position: { x: 0, y: sIdx * gapY * 4 },
        data: { label: s.scope.toUpperCase() },
        style: {
          background: SCOPE_COLORS[s.scope],
          color: "white",
          border: "none",
          borderRadius: 8,
          padding: "6px 12px",
          fontWeight: 600,
          boxShadow: `0 0 16px ${SCOPE_COLORS[s.scope]}50`,
        },
      });

      const values = s.raw ?? {};
      const mcp =
        (values.mcpServers as Record<string, unknown> | undefined) ?? {};
      const hooks = (values.hooks as Record<string, unknown> | undefined) ?? {};

      let childY = sIdx * gapY * 4;
      Object.keys(mcp).forEach((name, i) => {
        const id = `mcp-${s.scope}-${name}`;
        nodes.push({
          id,
          position: { x: gapX, y: childY + i * 40 },
          data: { label: `MCP: ${name}` },
          style: {
            border: `2px solid ${SCOPE_COLORS[s.scope]}`,
            background: "rgba(15,23,42,0.9)",
            color: "#e2e8f0",
            borderRadius: 6,
            padding: "4px 8px",
            fontSize: 11,
          },
        });
        edges.push({
          id: `e-${scopeId}-${id}`,
          source: scopeId,
          target: id,
          style: { stroke: SCOPE_COLORS[s.scope] },
        });
      });

      Object.keys(hooks).forEach((ev, i) => {
        const id = `hook-${s.scope}-${ev}`;
        nodes.push({
          id,
          position: { x: gapX * 2, y: childY + i * 40 },
          data: { label: `Hook: ${ev}` },
          style: {
            border: `2px dashed ${SCOPE_COLORS[s.scope]}`,
            background: "rgba(15,23,42,0.9)",
            color: "#e2e8f0",
            borderRadius: 6,
            padding: "4px 8px",
            fontSize: 11,
          },
        });
        edges.push({
          id: `e-${scopeId}-${id}`,
          source: scopeId,
          target: id,
          style: { stroke: SCOPE_COLORS[s.scope], strokeDasharray: "4 4" },
        });
      });

      y = childY;
    });

    return { nodes, edges };
  }, [scopes]);

  if (loading && !scopes) {
    return <div className="h-96 animate-pulse rounded-xl bg-slate-800/40" />;
  }

  if (nodes.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900/40 text-sm text-slate-500">
        No servers/agents/hooks configured
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      <h3 className="border-b border-slate-800/60 px-4 py-3 text-[13px] font-semibold text-slate-200">
        Dependency Graph
      </h3>
      <div className="h-[500px] w-full">
        <ReactFlow nodes={nodes} edges={edges} fitView>
          <Background className="bg-slate-950" color="#334155" />
          <Controls className="bg-slate-900 border-slate-700" />
          <MiniMap pannable zoomable className="bg-slate-900" maskColor="rgba(15,23,42,0.7)" nodeColor={(n) => n.style?.background as string || '#334155'} />
        </ReactFlow>
      </div>
    </div>
  );
}

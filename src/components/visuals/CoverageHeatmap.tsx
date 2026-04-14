"use client";

import React from "react";
import { scaleLinear } from "d3-scale";
import { interpolateRgb } from "d3-interpolate";
import { useConfig } from "@/lib/config-context";
import type { Scope } from "@/types";

const interpolateBlues = interpolateRgb("rgba(30,41,59,0.4)", "#3b82f6");

const CATEGORIES = [
  "Permissions",
  "Hooks",
  "MCP",
  "Plugins",
  "Env",
  "Status",
] as const;
const SCOPES: Scope[] = ["defaults", "user", "project", "local", "managed"];

function coverageFor(
  category: string,
  values: Record<string, unknown> | undefined,
): number {
  if (!values) return 0;
  switch (category) {
    case "Permissions": {
      const p = values.permissions as
        | { allow?: unknown[]; ask?: unknown[]; deny?: unknown[] }
        | undefined;
      if (!p) return 0;
      const total =
        (p.allow?.length ?? 0) + (p.ask?.length ?? 0) + (p.deny?.length ?? 0);
      return Math.min(100, total * 5);
    }
    case "Hooks": {
      const h = values.hooks as Record<string, unknown> | undefined;
      return h ? Math.min(100, Object.keys(h).length * 10) : 0;
    }
    case "MCP": {
      const m = values.mcpServers as Record<string, unknown> | undefined;
      return m ? Math.min(100, Object.keys(m).length * 15) : 0;
    }
    case "Plugins": {
      const p = values.enabledPlugins as Record<string, unknown> | undefined;
      return p ? Math.min(100, Object.keys(p).length * 5) : 0;
    }
    case "Env": {
      const e = values.env as Record<string, unknown> | undefined;
      return e ? Math.min(100, Object.keys(e).length * 10) : 0;
    }
    case "Status": {
      return values.statusLine ? 100 : 0;
    }
    default:
      return 0;
  }
}

export function CoverageHeatmap() {
  const { scopes, loading } = useConfig();

  if (loading && !scopes) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-800/40" />;
  }

  const scale = scaleLinear<number>().domain([0, 100]).range([0, 1]);
  const byLevel = new Map<Scope, Record<string, unknown>>();
  (scopes ?? []).forEach((s) => byLevel.set(s.scope, s.raw ?? {}));

  return (
    <div className="glass-card p-4">
      <h3 className="mb-3 text-[13px] font-semibold text-slate-200">
        Coverage Heatmap
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr>
              <th className="px-2 py-2 text-left font-medium text-slate-500">
                Category
              </th>
              {SCOPES.map((s) => (
                <th
                  key={s}
                  className="px-2 py-2 text-center font-medium capitalize text-slate-500"
                >
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((cat) => (
              <tr key={cat} className="border-t border-slate-800/40">
                <td className="px-2 py-2 font-medium text-slate-300">{cat}</td>
                {SCOPES.map((s) => {
                  const coverage = coverageFor(cat, byLevel.get(s));
                  const bg = interpolateBlues(scale(coverage));
                  const textCls =
                    coverage > 60 ? "text-white" : "text-slate-300";
                  return (
                    <td
                      key={s}
                      className={`border border-slate-800/40 px-2 py-2 text-center font-mono ${textCls}`}
                      style={{ backgroundColor: bg }}
                      title={`${cat} / ${s}: ${coverage}%`}
                    >
                      {coverage}%
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { useConfig } from "@/lib/config-context";

interface CategoryData {
  key: string;
  label: string;
  score: number;
  issues?: string[];
}

function toneFor(score: number): { bar: string; icon: React.ReactElement; text: string; glow: string } {
  if (score >= 80) {
    return {
      bar: "bg-emerald-500",
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
      text: "text-emerald-400",
      glow: "shadow-[0_0_12px_rgba(52,211,153,0.25)]",
    };
  }
  if (score >= 50) {
    return {
      bar: "bg-amber-500",
      icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
      text: "text-amber-400",
      glow: "shadow-[0_0_12px_rgba(251,191,36,0.25)]",
    };
  }
  return {
    bar: "bg-rose-500",
    icon: <AlertCircle className="h-4 w-4 text-rose-400" />,
    text: "text-rose-400",
    glow: "shadow-[0_0_12px_rgba(251,113,133,0.25)]",
  };
}

export function HealthBreakdown() {
  const { health, loading } = useConfig();
  const [expanded, setExpanded] = useState<string | null>(null);

  if (loading && !health) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-800/40" />;
  }

  if (!health) {
    return (
      <div className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-4 text-sm text-slate-500">
        No data
      </div>
    );
  }

  const findCat = (name: string) => health.find((h) => h.category === name);
  const categories: CategoryData[] = [
    {
      key: "permissions",
      label: "Permissions",
      score: findCat("Permissions")?.score ?? 0,
      issues: findCat("Permissions")?.issues,
    },
    {
      key: "hooks",
      label: "Hooks",
      score: findCat("Hooks")?.score ?? 0,
      issues: findCat("Hooks")?.issues,
    },
    {
      key: "mcp",
      label: "MCP",
      score: findCat("MCP Servers")?.score ?? 0,
      issues: findCat("MCP Servers")?.issues,
    },
    {
      key: "plugins",
      label: "Plugins",
      score: findCat("Plugins")?.score ?? 0,
      issues: findCat("Plugins")?.issues,
    },
    {
      key: "conflicts",
      label: "Conflicts",
      score: findCat("Conflicts")?.score ?? 0,
      issues: findCat("Conflicts")?.issues,
    },
    {
      key: "hygiene",
      label: "Hygiene",
      score: findCat("Hygiene")?.score ?? 0,
      issues: findCat("Hygiene")?.issues,
    },
  ];
  const total = Math.round(
    categories.reduce((acc, c) => acc + c.score, 0) / (categories.length || 1),
  );

  const totalTone = toneFor(total);

  return (
    <div className="glass-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-slate-200">
          Health Breakdown
        </h3>
        <span className={`text-lg font-bold ${totalTone.text}`}>{total}/100</span>
      </div>
      <div className="space-y-2">
        {categories.map((c) => {
          const { bar, icon, text, glow } = toneFor(c.score);
          const isOpen = expanded === c.key;
          return (
            <div key={c.key} className="rounded-lg border border-slate-800/60 bg-slate-900/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : c.key)}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-slate-800/40 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <span className={`transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`}>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </span>
                <span className={text}>{icon}</span>
                <span className="flex-1 text-[13px] font-medium text-slate-300">
                  {c.label}
                </span>
                <span className={`font-mono text-xs font-medium ${text}`}>
                  {c.score}
                </span>
              </button>
              <div className="h-1.5 w-full bg-slate-800/60">
                <div
                  className={`h-full ${bar} ${glow} rounded-full transition-all duration-500`}
                  style={{ width: `${c.score}%` }}
                />
              </div>
              {isOpen && c.issues && c.issues.length > 0 ? (
                <ul className="space-y-1 px-4 pb-3 pt-2 text-xs text-slate-400">
                  {c.issues.map((iss, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-500" />
                      <span>{iss}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {isOpen && (!c.issues || c.issues.length === 0) ? (
                <div className="px-4 pb-3 pt-2 text-xs text-slate-500">No issues</div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

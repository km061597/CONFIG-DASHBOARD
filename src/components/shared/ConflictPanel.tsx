"use client";

import React from "react";
import { AlertTriangle, AlertCircle, Info } from "lucide-react";
import type { Conflict } from "@/types";
import { useConfig } from "@/lib/config-context";

const SEVERITY: Record<string, { icon: React.ReactElement; cls: string; badge: string }> = {
  high: {
    icon: <AlertCircle className="h-4 w-4" />,
    cls: "border-red-200/60 bg-red-50/50 text-red-800",
    badge: "bg-red-100 text-red-700",
  },
  medium: {
    icon: <AlertTriangle className="h-4 w-4" />,
    cls: "border-amber-200/60 bg-amber-50/50 text-amber-800",
    badge: "bg-amber-100 text-amber-700",
  },
  low: {
    icon: <Info className="h-4 w-4" />,
    cls: "border-blue-200/60 bg-blue-50/50 text-blue-800",
    badge: "bg-blue-100 text-blue-700",
  },
};

export interface ConflictPanelProps {
  onJump?: (conflict: Conflict) => void;
}

export function ConflictPanel({ onJump }: ConflictPanelProps) {
  const { conflicts, loading } = useConfig();

  if (loading && !conflicts) {
    return <div className="h-20 animate-pulse rounded-lg bg-gray-200" />;
  }

  if (!conflicts || conflicts.length === 0) {
    return (
      <div className="rounded-lg border border-emerald-200/60 bg-emerald-50/50 p-3 text-sm text-emerald-700">
        No conflicts detected
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
        Conflicts ({conflicts.length})
      </h3>
      {conflicts.map((c, i) => {
        const sev = SEVERITY[c.severity ?? "medium"] ?? SEVERITY.medium;
        return (
          <button
            key={`${c.key}-${i}`}
            type="button"
            onClick={() => onJump?.(c)}
            className={`flex w-full items-start gap-2.5 rounded-lg border p-3 text-left transition-all duration-150 hover:translate-x-0.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${sev.cls}`}
          >
            <span className="mt-0.5">{sev.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-[13px] font-medium">{c.key}</span>
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${sev.badge}`}>
                  {c.severity}
                </span>
              </div>
              <div className="mt-1 truncate text-xs text-gray-600">{c.message}</div>
              {c.scopes && c.scopes.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {c.scopes.map((sv) => (
                    <span
                      key={sv.scope}
                      className="rounded bg-white/60 px-1.5 py-0.5 text-[10px] font-medium text-gray-600"
                    >
                      {sv.scope}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}

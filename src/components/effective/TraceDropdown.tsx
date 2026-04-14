"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Scope } from "@/types";

const SCOPE_COLORS: Record<Scope, string> = {
  managed: "var(--scope-managed)",
  local: "var(--scope-local)",
  project: "var(--scope-project)",
  user: "var(--scope-user)",
  defaults: "var(--scope-defaults)",
};

export interface TraceEntry {
  scope: Scope;
  value: unknown;
  winner?: boolean;
}

export interface TraceDropdownProps {
  trace: TraceEntry[];
}

export function TraceDropdown({ trace }: TraceDropdownProps) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        {open ? (
          <ChevronDown className="h-3 w-3" />
        ) : (
          <ChevronRight className="h-3 w-3" />
        )}
        Trace ({trace.length})
      </button>
      {open ? (
        <div className="mt-1.5 space-y-1 rounded-lg border border-slate-700/60 bg-slate-900/80 p-2.5 shadow-lg">
          {trace.map((t, i) => (
            <div
              key={`${t.scope}-${i}`}
              className="flex items-center gap-2.5 text-xs"
            >
              <span
                className="h-2 w-2 flex-shrink-0 rounded-full shadow-[0_0_6px]"
                style={{ backgroundColor: SCOPE_COLORS[t.scope], boxShadow: `0 0 6px ${SCOPE_COLORS[t.scope]}` }}
              />
              <span
                className={`w-16 capitalize ${t.winner ? "font-semibold text-slate-200" : "text-slate-500"}`}
              >
                {t.scope}
              </span>
              <span className="truncate font-mono text-[11px] text-slate-400">
                {JSON.stringify(t.value)}
              </span>
              {t.winner ? (
                <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 border border-emerald-500/20">
                  winner
                </span>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

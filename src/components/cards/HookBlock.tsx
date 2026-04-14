"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import type { HookEntry } from "@/types";

export interface HookBlockProps {
  hook: HookEntry;
}

export function HookBlock({ hook }: HookBlockProps) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-3 transition-all hover:border-slate-600 hover:bg-slate-800/40">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[13px] font-semibold text-slate-200">
            {hook.event}
          </span>
          {hook.matcher ? (
            <span className="truncate font-mono text-[11px] text-slate-500">
              {hook.matcher}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {hook.orphan ? (
            <span
              title="Script not found"
              className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400 border border-amber-500/20"
            >
              <AlertTriangle className="h-3 w-3" /> orphan
            </span>
          ) : null}
          <span className="rounded bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-700">
            {hook.source ?? "settings.json"}
          </span>
        </div>
      </div>
      <pre className="mt-2 overflow-x-auto whitespace-pre rounded-lg bg-slate-950/60 p-2.5 font-mono text-[12px] text-slate-400 border border-slate-800">
        {hook.command}
      </pre>
    </div>
  );
}

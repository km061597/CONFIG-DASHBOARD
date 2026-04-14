"use client";

import React, { ReactNode, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  AlertCircle,
} from "lucide-react";
import type { Scope, ScopeLevel } from "@/types";

const SCOPE_COLORS: Record<Scope, string> = {
  managed: "var(--scope-managed)",
  local: "var(--scope-local)",
  project: "var(--scope-project)",
  user: "var(--scope-user)",
  defaults: "var(--scope-defaults)",
};

export interface ScopeCardProps {
  scope: ScopeLevel;
  dragHandleProps?: Record<string, unknown>;
  children?: ReactNode;
  defaultOpen?: boolean;
}

export function ScopeCard({
  scope,
  dragHandleProps,
  children,
  defaultOpen = true,
}: ScopeCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const color = SCOPE_COLORS[scope.scope];
  const count = scope.raw ? Object.keys(scope.raw).length : 0;
  const missing = !scope.exists;
  const parseError = scope.error;
  const empty = !missing && !parseError && count === 0;

  return (
    <div className="glass-card overflow-hidden">
      <div
        className="h-1 w-full"
        style={{
          background: `linear-gradient(90deg, ${color}, ${color}66)`,
          boxShadow: missing ? "none" : `0 0 12px ${color}40`,
        }}
        aria-hidden
      />
      <div className="flex items-center gap-2 px-4 py-3.5">
        {dragHandleProps ? (
          <button
            type="button"
            {...dragHandleProps}
            className="cursor-grab rounded p-1 text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            aria-label="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex flex-1 items-center gap-2 rounded text-left transition-colors hover:bg-slate-800/40 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          aria-expanded={open}
        >
          {open ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
          <span className="text-sm font-semibold capitalize text-slate-200">
            {scope.scope}
          </span>
          <span className="text-xs font-medium text-slate-500">({count})</span>
          {scope.path ? (
            <span className="truncate font-mono text-[11px] text-slate-600">
              {scope.path}
            </span>
          ) : null}
        </button>
        {parseError ? (
          <span
            className="inline-flex items-center gap-1 rounded bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-400 border border-rose-500/20"
            title={parseError}
          >
            <AlertCircle className="h-3 w-3" /> parse error
          </span>
        ) : null}
        {missing ? (
          <span className="rounded bg-slate-800/60 px-2 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-700">
            missing
          </span>
        ) : null}
      </div>
      {open ? (
        <div className="border-t border-slate-800/60">
          {empty ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              No settings
            </div>
          ) : missing ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              File not present
            </div>
          ) : (
            children
          )}
        </div>
      ) : null}
    </div>
  );
}

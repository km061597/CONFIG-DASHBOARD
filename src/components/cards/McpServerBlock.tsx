"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import type { McpServer } from "@/types";
import { Toggle } from "@/components/shared/ui/Toggle";

export interface McpServerBlockProps {
  server: McpServer;
  onToggle?: (enabled: boolean) => void;
  onDelete?: () => void;
}

export function McpServerBlock({
  server,
  onToggle,
  onDelete,
}: McpServerBlockProps) {
  const enabled = server.enabled !== false;
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-3 transition-all hover:border-slate-600 hover:bg-slate-800/40">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-semibold text-slate-200">
              {server.name}
            </span>
            {server.transport ? (
              <span className="rounded bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-mono uppercase text-slate-500 border border-slate-700">
                {server.transport}
              </span>
            ) : null}
          </div>
          {server.command ? (
            <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
              {server.command}
            </p>
          ) : null}
          {server.url ? (
            <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
              {server.url}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Toggle checked={enabled} onChange={(v) => onToggle?.(v)} />
          {onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="rounded p-1 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              aria-label="Delete server"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
      {server.headers && Object.keys(server.headers).length > 0 ? (
        <div className="mt-2 rounded-lg bg-slate-900/60 p-2 border border-slate-800">
          {Object.entries(server.headers).map(([k, v]) => (
            <div
              key={k}
              className="flex gap-2 font-mono text-[11px] text-slate-400"
            >
              <span className="text-slate-500">{k}:</span>
              <span className="truncate text-slate-300">{String(v)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

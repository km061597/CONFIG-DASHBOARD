"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useConfig } from "@/lib/config-context";
import type { Scope } from "@/types";
import { TraceDropdown, TraceEntry } from "./TraceDropdown";

const SCOPE_COLORS: Record<Scope, string> = {
  managed: "var(--scope-managed)",
  local: "var(--scope-local)",
  project: "var(--scope-project)",
  user: "var(--scope-user)",
  defaults: "var(--scope-defaults)",
};

interface FlatRow {
  key: string;
  value: unknown;
  winner?: Scope;
  trace: TraceEntry[];
}

function flatten(
  obj: unknown,
  prefix = "",
): Array<{ key: string; value: unknown }> {
  if (obj === null || obj === undefined) return [];
  if (typeof obj !== "object" || Array.isArray(obj)) {
    return [{ key: prefix, value: obj }];
  }
  const out: Array<{ key: string; value: unknown }> = [];
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      out.push(...flatten(v, nextKey));
    } else {
      out.push({ key: nextKey, value: v });
    }
  }
  return out;
}

export function EffectiveConfig() {
  const { effective, scopes, loading } = useConfig();
  const [query, setQuery] = useState("");

  const rows = useMemo<FlatRow[]>(() => {
    if (!effective?.settings) return [];
    const flat = flatten(effective.settings);
    return flat.map(({ key, value }) => {
      const trace: TraceEntry[] = [];
      (scopes ?? []).forEach((s) => {
        const segs = key.split(".");
        let cur: unknown = s.raw;
        for (const seg of segs) {
          if (
            cur &&
            typeof cur === "object" &&
            seg in (cur as Record<string, unknown>)
          ) {
            cur = (cur as Record<string, unknown>)[seg];
          } else {
            cur = undefined;
            break;
          }
        }
        if (cur !== undefined) {
          trace.push({ scope: s.scope, value: cur });
        }
      });
      const winner: Scope | undefined =
        effective.trace?.[key]?.scope ?? trace[trace.length - 1]?.scope;
      trace.forEach((t) => {
        if (t.scope === winner) t.winner = true;
      });
      return { key, value, winner, trace };
    });
  }, [effective, scopes]);

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter(
      (r) =>
        r.key.toLowerCase().includes(q) ||
        JSON.stringify(r.value).toLowerCase().includes(q),
    );
  }, [rows, query]);

  if (loading && !effective) {
    return (
      <div className="space-y-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-8 animate-pulse rounded bg-slate-800/40" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700/60 bg-slate-900/30 p-8 text-center text-sm text-slate-500">
        Configure Claude Code first
      </div>
    );
  }

  return (
    <div className="glass-card">
      <div className="flex items-center gap-3 border-b border-slate-800/60 bg-slate-900/30 p-4">
        <Search className="h-4 w-4 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter keys or values…"
          className="flex-1 bg-transparent text-[13px] text-slate-200 outline-none placeholder:text-slate-600"
        />
        <span className="rounded-lg bg-slate-800/60 px-2.5 py-1 text-[11px] font-medium text-slate-400 border border-slate-700">
          {filtered.length} / {rows.length}
        </span>
      </div>
      <div className="max-h-[600px] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-500 backdrop-blur">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Key</th>
              <th className="px-4 py-3 text-left font-medium">Value</th>
              <th className="px-4 py-3 text-left font-medium">Winner</th>
              <th className="px-4 py-3 text-left font-medium">Trace</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.key}
                className="border-t border-slate-800/40 transition-colors hover:bg-slate-800/30"
              >
                <td className="px-4 py-3 font-mono text-[12px] text-slate-300">
                  {r.key}
                </td>
                <td className="max-w-xs truncate px-4 py-3 font-mono text-[12px] text-slate-400">
                  {JSON.stringify(r.value)}
                </td>
                <td className="px-4 py-3">
                  {r.winner ? (
                    <span className="inline-flex items-center gap-1.5 text-xs capitalize text-slate-300">
                      <span
                        className="h-2 w-2 rounded-full shadow-[0_0_6px]"
                        style={{
                          backgroundColor: SCOPE_COLORS[r.winner],
                          boxShadow: `0 0 6px ${SCOPE_COLORS[r.winner]}`,
                        }}
                      />
                      {r.winner}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <TraceDropdown trace={r.trace} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

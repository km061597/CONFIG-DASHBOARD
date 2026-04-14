"use client";

import React, { useState } from "react";
import { useConfig } from "@/lib/config-context";
import type { Scope } from "@/types";

const SCOPE_ORDER: Scope[] = [
  "defaults",
  "user",
  "project",
  "local",
  "managed",
];
const SCOPE_COLORS: Record<Scope, string> = {
  managed: "var(--scope-managed)",
  local: "var(--scope-local)",
  project: "var(--scope-project)",
  user: "var(--scope-user)",
  defaults: "var(--scope-defaults)",
};

export function ScopeFunnel() {
  const { scopes, loading } = useConfig();
  const [hover, setHover] = useState<Scope | null>(null);

  if (loading && !scopes) {
    return (
      <div className="space-y-3">
        {SCOPE_ORDER.map((s) => (
          <div key={s} className="h-16 animate-pulse rounded-xl bg-slate-800/40" />
        ))}
      </div>
    );
  }

  const counts = new Map<Scope, number>();
  (scopes ?? []).forEach((s) =>
    counts.set(s.scope, Object.keys(s.raw ?? {}).length),
  );

  return (
    <div className="glass-card p-4">
      <h3 className="mb-2 text-[13px] font-semibold text-slate-200">Scope Funnel</h3>
      <p className="mb-4 text-xs text-slate-500">
        Merge precedence (bottom overrides top): defaults → user → project → local → managed
      </p>
      <div className="flex flex-col items-center gap-0.5">
        {SCOPE_ORDER.map((s, i) => {
          const count = counts.get(s) ?? 0;
          const isHover = hover === s;
          const color = SCOPE_COLORS[s];
          return (
            <React.Fragment key={s}>
              <div
                onMouseEnter={() => setHover(s)}
                onMouseLeave={() => setHover(null)}
                className={`flex w-full max-w-md items-center justify-between rounded-xl border px-4 py-3 text-sm transition-all duration-200 ${
                  isHover ? "scale-[1.01] translate-x-0.5" : ""
                }`}
                style={{
                  borderColor: color,
                  backgroundColor: isHover
                    ? `color-mix(in srgb, ${color} 20%, rgba(15,23,42,0.6))`
                    : `color-mix(in srgb, ${color} 10%, rgba(15,23,42,0.4))`,
                  boxShadow: isHover ? `0 0 20px ${color}30` : `0 0 8px ${color}15`,
                }}
              >
                <span className="font-semibold capitalize text-slate-200">
                  {s}
                </span>
                <span className="rounded-full bg-slate-900/60 px-3 py-1 text-[11px] font-mono font-medium text-slate-300 border border-slate-700">
                  {count} keys
                </span>
              </div>
              {i < SCOPE_ORDER.length - 1 ? (
                <div className="flex h-4 w-0.5 items-center justify-center" aria-hidden>
                  <div className="h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-slate-600 translate-y-1" />
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

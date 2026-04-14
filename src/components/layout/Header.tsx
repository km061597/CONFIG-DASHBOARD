"use client";

import React from "react";
import { RefreshCw, Activity } from "lucide-react";
import { useConfig } from "@/lib/config-context";

export function Header() {
  const { health, refresh, loading } = useConfig();
  const score =
    health && health.length
      ? Math.round(health.reduce((a, h) => a + h.score, 0) / health.length)
      : 0;

  const scoreColor =
    score >= 80 ? "text-emerald-400" : score >= 50 ? "text-amber-400" : "text-rose-400";
  const scoreBg =
    score >= 80 ? "bg-emerald-500/10" : score >= 50 ? "bg-amber-500/10" : "bg-rose-500/10";
  const scoreRing =
    score >= 80 ? "stroke-emerald-400" : score >= 50 ? "stroke-amber-400" : "stroke-rose-400";

  const circumference = 2 * Math.PI * 14;
  const offset = circumference - (score / 100) * circumference;

  return (
    <header
      className="flex h-16 items-center justify-between border-b border-slate-800/60 bg-slate-900/60 px-6 backdrop-blur-md"
      style={{ gridArea: "header" }}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-lg shadow-blue-500/20">
          <Activity className="h-4 w-4" />
        </div>
        <h1 className="text-base font-semibold tracking-tight text-slate-100">
          Claude Code Config
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <div className={`flex items-center gap-3 rounded-full px-4 py-1.5 ${scoreBg} border border-white/5`}>
          <div className="relative h-8 w-8">
            <svg className="h-8 w-8 -rotate-90" viewBox="0 0 32 32">
              <circle
                cx="16"
                cy="16"
                r="14"
                stroke="currentColor"
                strokeWidth="3"
                fill="transparent"
                className="text-slate-700"
              />
              <circle
                cx="16"
                cy="16"
                r="14"
                stroke="currentColor"
                strokeWidth="3"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className={scoreRing}
              />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center text-[10px] font-bold ${scoreColor}`}>
              {score}
            </span>
          </div>
          <span className={`text-sm font-medium ${scoreColor}`}>Health Score</span>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-medium text-slate-300 transition-all hover:border-slate-600 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>
    </header>
  );
}

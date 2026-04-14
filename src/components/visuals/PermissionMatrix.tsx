"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { useConfig } from "@/lib/config-context";

const TOOL_CATEGORIES = [
  "Bash",
  "Read",
  "Write",
  "Edit",
  "WebFetch",
  "Grep",
  "Other",
] as const;
type Category = (typeof TOOL_CATEGORIES)[number];

type Bucket = "allow" | "ask" | "deny";

function classify(rule: string): Category {
  const m = rule.match(/^([A-Za-z]+)\(/);
  if (!m) return "Other";
  const tool = m[1] as Category;
  return (TOOL_CATEGORIES as readonly string[]).includes(tool) ? tool : "Other";
}

export function PermissionMatrix() {
  const { effective, loading } = useConfig();
  const [expanded, setExpanded] = useState<{
    cat: Category;
    bucket: Bucket;
  } | null>(null);

  if (loading && !effective) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-800/40" />;
  }

  const perms = (effective?.settings?.permissions as {
    allow?: string[];
    ask?: string[];
    deny?: string[];
  }) ?? { allow: [], ask: [], deny: [] };

  const matrix: Record<Category, Record<Bucket, string[]>> = {} as Record<
    Category,
    Record<Bucket, string[]>
  >;
  TOOL_CATEGORIES.forEach((c) => {
    matrix[c] = { allow: [], ask: [], deny: [] };
  });

  (["allow", "ask", "deny"] as Bucket[]).forEach((b) => {
    (perms[b] ?? []).forEach((rule) => {
      const cat = classify(rule);
      matrix[cat][b].push(rule);
    });
  });

  const hasDoubleSlash = (rule: string): boolean => rule.includes("//");

  const bucketStyle: Record<Bucket, string> = {
    allow: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    ask: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    deny: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  };

  return (
    <div className="glass-card p-4">
      <h3 className="mb-3 text-[13px] font-semibold text-slate-200">
        Permission Matrix
      </h3>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th className="px-2 py-2 text-left font-medium text-slate-500">
              Tool
            </th>
            <th className="px-2 py-2 text-center font-medium text-emerald-400">
              Allow
            </th>
            <th className="px-2 py-2 text-center font-medium text-amber-400">
              Ask
            </th>
            <th className="px-2 py-2 text-center font-medium text-rose-400">
              Deny
            </th>
          </tr>
        </thead>
        <tbody>
          {TOOL_CATEGORIES.map((cat) => (
            <React.Fragment key={cat}>
              <tr className="border-t border-slate-800/40">
                <td className="px-2 py-2 font-medium text-slate-300">{cat}</td>
                {(["allow", "ask", "deny"] as Bucket[]).map((b) => {
                  const rules = matrix[cat][b];
                  const bad = rules.some(hasDoubleSlash);
                  return (
                    <td
                      key={b}
                      className={`cursor-pointer rounded border border-slate-800/60 px-2 py-2 text-center font-mono transition-colors hover:brightness-110 ${bucketStyle[b]} ${
                        bad ? "ring-2 ring-rose-500/30" : ""
                      }`}
                      onClick={() =>
                        setExpanded(
                          expanded?.cat === cat && expanded.bucket === b
                            ? null
                            : { cat, bucket: b },
                        )
                      }
                    >
                      {rules.length}
                      {bad ? (
                        <AlertCircle className="ml-1 inline h-3 w-3 text-rose-400" />
                      ) : null}
                    </td>
                  );
                })}
              </tr>
              {expanded?.cat === cat ? (
                <tr>
                  <td colSpan={4} className="bg-slate-900/40 px-3 py-3">
                    <div className="space-y-1">
                      {matrix[cat][expanded.bucket].length === 0 ? (
                        <div className="text-xs text-slate-500">No rules</div>
                      ) : (
                        matrix[cat][expanded.bucket].map((r, i) => (
                          <div
                            key={i}
                            className={`font-mono text-[11px] ${
                              hasDoubleSlash(r)
                                ? "font-medium text-rose-400"
                                : "text-slate-400"
                            }`}
                          >
                            {r}
                            {hasDoubleSlash(r) ? " ← double-slash bug" : ""}
                          </div>
                        ))
                      )}
                    </div>
                  </td>
                </tr>
              ) : null}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

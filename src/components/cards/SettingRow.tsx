"use client";

import React from "react";
import type { Scope } from "@/types";
import { Toggle } from "@/components/shared/ui/Toggle";
import { Select } from "@/components/shared/ui/Select";
import { ChipInput } from "@/components/shared/ui/ChipInput";

const SCOPE_COLORS: Record<Scope, string> = {
  managed: "var(--scope-managed)",
  local: "var(--scope-local)",
  project: "var(--scope-project)",
  user: "var(--scope-user)",
  defaults: "var(--scope-defaults)",
};

export interface SettingRowProps {
  settingKey: string;
  value: unknown;
  sourceScope?: Scope;
  onChange?: (v: unknown) => void;
  options?: { label: string; value: string }[];
  disabled?: boolean;
}

export function SettingRow({
  settingKey,
  value,
  sourceScope,
  onChange,
  options,
  disabled,
}: SettingRowProps) {
  const renderEditor = () => {
    if (typeof value === "boolean") {
      return (
        <Toggle
          checked={value}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
        />
      );
    }
    if (options && typeof value === "string") {
      return (
        <Select
          value={value}
          options={options}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
        />
      );
    }
    if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      return (
        <ChipInput values={value as string[]} onChange={(v) => onChange?.(v)} />
      );
    }
    if (typeof value === "string" || typeof value === "number") {
      return (
        <input
          type={typeof value === "number" ? "number" : "text"}
          value={String(value)}
          disabled={disabled}
          onChange={(e) =>
            onChange?.(
              typeof value === "number"
                ? Number(e.target.value)
                : e.target.value,
            )
          }
          className="rounded-lg border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-sm text-slate-200 placeholder:text-slate-600 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
      );
    }
    return (
      <span className="truncate font-mono text-xs text-slate-500">
        {JSON.stringify(value)}
      </span>
    );
  };

  return (
    <div className="group flex items-center justify-between gap-3 rounded-lg py-1.5 px-2 transition-colors hover:bg-slate-800/30">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {sourceScope ? (
          <span
            className="h-2 w-2 flex-shrink-0 rounded-full shadow-[0_0_6px]"
            style={{ backgroundColor: SCOPE_COLORS[sourceScope], boxShadow: `0 0 6px ${SCOPE_COLORS[sourceScope]}` }}
            title={`source: ${sourceScope}`}
          />
        ) : null}
        <span className="truncate text-[13px] text-slate-400">{settingKey}</span>
      </div>
      <div className="flex-shrink-0 opacity-80 transition-opacity group-hover:opacity-100">
        {renderEditor()}
      </div>
    </div>
  );
}

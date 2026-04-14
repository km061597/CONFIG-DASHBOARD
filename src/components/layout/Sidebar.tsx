"use client";

import React from "react";
import { useConfig } from "@/lib/config-context";
import { Toggle } from "@/components/shared/ui/Toggle";
import type { Scope } from "@/types";

const SCOPE_COLORS: Record<Scope, string> = {
  managed: "var(--scope-managed)",
  local: "var(--scope-local)",
  project: "var(--scope-project)",
  user: "var(--scope-user)",
  defaults: "var(--scope-defaults)",
};

const SCOPE_LABELS: Record<Scope, string> = {
  managed: "Managed",
  local: "Local",
  project: "Project",
  user: "User",
  defaults: "Defaults",
};

interface QuickToggleProps {
  label: string;
  settingKey: string;
}

function QuickToggle({ label, settingKey }: QuickToggleProps) {
  const { effective, patchScope } = useConfig();
  const current = Boolean(effective?.settings?.[settingKey]);
  return (
    <div className="group flex items-center justify-between rounded-lg px-3 py-2 transition-colors hover:bg-slate-800/40">
      <span className="text-[13px] text-slate-400">{label}</span>
      <Toggle
        checked={current}
        onChange={(v) => patchScope("user", settingKey, v)}
      />
    </div>
  );
}

export function Sidebar() {
  const { scopes } = useConfig();
  const active: Scope[] = (
    ["managed", "local", "project", "user", "defaults"] as Scope[]
  ).filter((s) => scopes?.some((sc) => sc.scope === s && sc.exists));

  return (
    <aside
      className="flex h-full w-[260px] flex-col border-r border-slate-800/60 bg-slate-900/40 backdrop-blur"
      style={{ gridArea: "sidebar" }}
    >
      <div className="flex-1 overflow-y-auto p-4">
        <h2 className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Quick Toggles
        </h2>
        <div className="space-y-0.5 rounded-xl border border-slate-800/60 bg-slate-900/30 p-1">
          <QuickToggle label="Spinner Tips" settingKey="spinnerTipsEnabled" />
          <QuickToggle label="Always Thinking" settingKey="alwaysThinkingEnabled" />
          <QuickToggle label="Skip Dangerous Prompt" settingKey="skipDangerousModePermissionPrompt" />
        </div>
      </div>

      <div className="border-t border-slate-800/60 p-4">
        <h2 className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Active Scopes
        </h2>
        <div className="flex flex-col gap-1">
          {(["managed", "local", "project", "user", "defaults"] as Scope[]).map((s) => {
            const isActive = active.includes(s);
            return (
              <div
                key={s}
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-800/40"
              >
                <span
                  className="h-2 w-2 rounded-full shadow-[0_0_6px]"
                  style={{
                    backgroundColor: SCOPE_COLORS[s],
                    boxShadow: isActive ? `0 0 6px ${SCOPE_COLORS[s]}` : "none",
                    opacity: isActive ? 1 : 0.25,
                  }}
                />
                <span
                  className={`text-[12px] ${
                    isActive ? "font-medium text-slate-300" : "text-slate-600"
                  }`}
                >
                  {SCOPE_LABELS[s]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

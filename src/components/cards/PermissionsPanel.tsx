"use client";

import React from "react";
import { ChipInput } from "@/components/shared/ui/ChipInput";

export interface PermissionsLists {
  allow: string[];
  ask: string[];
  deny: string[];
}

export interface PermissionsPanelProps {
  permissions: PermissionsLists;
  onChange?: (next: PermissionsLists) => void;
  readOnly?: boolean;
}

export function PermissionsPanel({
  permissions,
  onChange,
  readOnly,
}: PermissionsPanelProps) {
  const update = (key: keyof PermissionsLists, values: string[]): void => {
    if (readOnly) return;
    onChange?.({ ...permissions, [key]: values });
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
          Allow ({permissions.allow.length})
        </div>
        <ChipInput
          values={permissions.allow}
          onChange={(v) => update("allow", v)}
          tone="green"
          placeholder="Bash(ls:*)"
        />
      </div>
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
          Ask ({permissions.ask.length})
        </div>
        <ChipInput
          values={permissions.ask}
          onChange={(v) => update("ask", v)}
          tone="yellow"
          placeholder="WebFetch(*)"
        />
      </div>
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-400">
          Deny ({permissions.deny.length})
        </div>
        <ChipInput
          values={permissions.deny}
          onChange={(v) => update("deny", v)}
          tone="red"
          placeholder="Bash(rm:*)"
        />
      </div>
    </div>
  );
}

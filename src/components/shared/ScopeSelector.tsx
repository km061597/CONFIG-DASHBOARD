"use client";

import React from "react";
import type { Scope } from "@/types";
import { Select } from "./ui/Select";

export interface ScopeSelectorProps {
  value: Scope | "all";
  onChange: (v: Scope | "all") => void;
  includeAll?: boolean;
}

const OPTIONS: { label: string; value: string }[] = [
  { label: "Managed", value: "managed" },
  { label: "Local", value: "local" },
  { label: "Project", value: "project" },
  { label: "User", value: "user" },
  { label: "Defaults", value: "defaults" },
];

export function ScopeSelector({
  value,
  onChange,
  includeAll = true,
}: ScopeSelectorProps) {
  const opts = includeAll
    ? [{ label: "All scopes", value: "all" }, ...OPTIONS]
    : OPTIONS;
  return (
    <Select
      value={value as string}
      options={opts}
      onChange={(v) => onChange(v as Scope | "all")}
    />
  );
}

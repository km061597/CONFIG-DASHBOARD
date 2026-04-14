"use client";

import { createContext, useContext } from "react";
import type {
  ScopeLevel,
  EffectiveConfig,
  Conflict,
  HealthScore,
  PatchRequest,
  Scope,
} from "@/types";

export interface ConfigContextValue {
  scopes: ScopeLevel[];
  effective: EffectiveConfig;
  conflicts: Conflict[];
  health: HealthScore[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  refresh: () => Promise<void>;
  patchScope: (scope: Scope, key: string, value: unknown) => Promise<void>;
}

export const ConfigContext = createContext<ConfigContextValue | null>(null);

export function useConfig(): ConfigContextValue {
  const ctx = useContext(ConfigContext);
  if (!ctx) {
    throw new Error("useConfig must be used within a ConfigContext.Provider");
  }
  return ctx;
}

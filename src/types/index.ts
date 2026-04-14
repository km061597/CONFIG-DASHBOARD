// Core type definitions for the Claude Code Config Dashboard.

export type Scope = "managed" | "local" | "project" | "user" | "defaults";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type JsonObject = { [key: string]: JsonValue };

export interface ScopeLevel {
  scope: Scope;
  path: string;
  raw: JsonObject | null;
  exists: boolean;
  error?: string;
  mtime?: number;
}

export interface Permissions {
  allow?: string[];
  ask?: string[];
  deny?: string[];
  [key: string]: JsonValue | undefined;
}

export interface HookEntry {
  event: string;
  matcher?: string;
  command: string;
  source: "settings.json" | "hooks.json";
  scope: Scope;
  orphan?: boolean;
}

export interface McpServer {
  name: string;
  command?: string;
  args?: string[];
  url?: string;
  headers?: Record<string, string>;
  description?: string;
  env?: Record<string, string>;
  enabled?: boolean;
  transport?: string;
}

export interface TraceEntry {
  scope: Scope;
  path: string;
}

export interface EffectiveConfig {
  settings: JsonObject;
  permissions: Permissions;
  hooks: JsonObject;
  mcpServers: Record<string, McpServer>;
  plugins: JsonObject;
  trace: Record<string, TraceEntry>;
}

export interface ConflictScopeValue {
  scope: Scope;
  value: JsonValue;
}

export interface Conflict {
  key: string;
  scopes: ConflictScopeValue[];
  severity: "warn" | "error";
  message?: string;
}

export type HealthCategory =
  | "Permissions"
  | "Hooks"
  | "MCP Servers"
  | "Plugins"
  | "Conflicts"
  | "Hygiene";

export interface HealthScore {
  category: HealthCategory;
  score: number;
  issues: string[];
}

export interface PatchRequest {
  scope: Scope;
  key: string;
  value: JsonValue;
}

export interface WriteError extends Error {
  code?: string;
  path?: string;
}

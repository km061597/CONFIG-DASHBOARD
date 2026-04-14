import type {
  EffectiveConfig,
  JsonObject,
  JsonValue,
  McpServer,
  Permissions,
  Scope,
  ScopeLevel,
  TraceEntry,
} from "@/types";

// Precedence (low -> high): defaults, user, project, local, managed
const PRECEDENCE: Scope[] = ["defaults", "user", "project", "local", "managed"];

function isPlainObject(v: unknown): v is JsonObject {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Deep-merge two JSON objects. `b` wins on scalar/array collisions. */
export function mergeDeep(a: JsonObject, b: JsonObject): JsonObject {
  const out: JsonObject = { ...a };
  for (const [k, bv] of Object.entries(b)) {
    const av = out[k];
    if (isPlainObject(av) && isPlainObject(bv)) {
      out[k] = mergeDeep(av, bv);
    } else {
      out[k] = bv as JsonValue;
    }
  }
  return out;
}

function dedupe<T>(arr: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of arr) {
    const key = typeof item === "string" ? item : JSON.stringify(item);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

function sortedByPrecedence(scopes: ScopeLevel[]): ScopeLevel[] {
  const map = new Map<Scope, ScopeLevel>();
  for (const s of scopes) map.set(s.scope, s);
  return PRECEDENCE.map((p) => map.get(p)).filter(
    (s): s is ScopeLevel => !!s && !!s.raw,
  );
}

function mergePermissions(ordered: ScopeLevel[]): Permissions {
  const out: Permissions = { allow: [], ask: [], deny: [] };
  for (const s of ordered) {
    const p = s.raw?.permissions;
    if (!isPlainObject(p)) continue;
    for (const key of ["allow", "ask", "deny"] as const) {
      const v = p[key];
      if (Array.isArray(v)) {
        out[key] = dedupe([...(out[key] ?? []), ...(v as string[])]);
      }
    }
    // passthrough: other permission keys (scalars/objects) follow merge rules
    for (const [k, v] of Object.entries(p)) {
      if (k === "allow" || k === "ask" || k === "deny") continue;
      const cur = out[k];
      if (isPlainObject(cur) && isPlainObject(v)) {
        out[k] = mergeDeep(cur, v);
      } else {
        out[k] = v as JsonValue;
      }
    }
  }
  return out;
}

function mergeMcpServers(ordered: ScopeLevel[]): Record<string, McpServer> {
  const out: Record<string, McpServer> = {};
  for (const s of ordered) {
    const m = s.raw?.mcpServers;
    if (!isPlainObject(m)) continue;
    for (const [name, def] of Object.entries(m)) {
      if (!isPlainObject(def)) continue;
      const existing = out[name];
      const merged = existing
        ? mergeDeep(existing as unknown as JsonObject, def)
        : def;
      out[name] = { ...(merged as unknown as McpServer), name };
    }
  }
  return out;
}

export function computeEffective(scopes: ScopeLevel[]): EffectiveConfig {
  const ordered = sortedByPrecedence(scopes); // low -> high

  let settings: JsonObject = {};
  const trace: Record<string, TraceEntry> = {};

  for (const s of ordered) {
    if (!s.raw) continue;
    for (const [k, v] of Object.entries(s.raw)) {
      const cur = settings[k];
      if (isPlainObject(cur) && isPlainObject(v)) {
        settings[k] = mergeDeep(cur, v);
      } else if (Array.isArray(cur) && Array.isArray(v)) {
        // Non-permissions arrays: REPLACE per spec
        settings[k] = v as JsonValue;
      } else {
        settings[k] = v as JsonValue;
      }
      // Trace records the last (highest-precedence) writer for each top-level key
      trace[k] = { scope: s.scope, path: s.path };
    }
  }

  const permissions = mergePermissions(ordered);
  settings.permissions = permissions as unknown as JsonValue;

  const mcpServers = mergeMcpServers(ordered);
  const hooks = isPlainObject(settings.hooks)
    ? (settings.hooks as JsonObject)
    : {};
  const plugins = isPlainObject(settings.enabledPlugins)
    ? (settings.enabledPlugins as JsonObject)
    : {};

  return {
    settings,
    permissions,
    hooks,
    mcpServers,
    plugins,
    trace,
  };
}

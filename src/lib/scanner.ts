import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import type { JsonObject, Scope, ScopeLevel } from "@/types";

const DEFAULTS_OBJECT: JsonObject = {
  permissions: { allow: [], ask: [], deny: [] },
  hooks: {},
  mcpServers: {},
  enabledPlugins: {},
};

/** Strip UTF-8 BOM, `//` line comments, and `/* * /` block comments. */
export function stripJsonc(input: string): string {
  let s = input;
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);

  let out = "";
  let i = 0;
  let inString = false;
  let stringChar = "";
  while (i < s.length) {
    const c = s[i];
    const n = s[i + 1];
    if (inString) {
      out += c;
      if (c === "\\" && i + 1 < s.length) {
        out += s[i + 1];
        i += 2;
        continue;
      }
      if (c === stringChar) inString = false;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      inString = true;
      stringChar = c;
      out += c;
      i += 1;
      continue;
    }
    if (c === "/" && n === "/") {
      while (i < s.length && s[i] !== "\n") i += 1;
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < s.length && !(s[i] === "*" && s[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

export async function safeReadJson(
  filePath: string,
): Promise<{
  raw: JsonObject | null;
  exists: boolean;
  error?: string;
  mtime?: number;
}> {
  try {
    const real = await fs.realpath(filePath);
    const stat = await fs.stat(real);
    const text = await fs.readFile(real, "utf8");
    const cleaned = stripJsonc(text);
    if (cleaned.trim().length === 0) {
      return { raw: {}, exists: true, mtime: stat.mtimeMs };
    }
    try {
      const parsed = JSON.parse(cleaned) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { raw: parsed as JsonObject, exists: true, mtime: stat.mtimeMs };
      }
      return {
        raw: null,
        exists: true,
        error: `Expected JSON object at root of ${filePath}`,
        mtime: stat.mtimeMs,
      };
    } catch (e) {
      return {
        raw: null,
        exists: true,
        error: `Parse error in ${filePath}: ${(e as Error).message}`,
        mtime: stat.mtimeMs,
      };
    }
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return { raw: null, exists: false };
    }
    if (err.code === "EACCES" || err.code === "EPERM") {
      return {
        raw: null,
        exists: true,
        error: `Permission denied: ${filePath}`,
      };
    }
    return {
      raw: null,
      exists: false,
      error: `${err.code ?? "ERROR"}: ${err.message}`,
    };
  }
}

async function findProjectSettings(startDir: string): Promise<string | null> {
  const seen = new Set<string>();
  let dir = startDir;
  while (true) {
    try {
      dir = await fs.realpath(dir);
    } catch {
      return null;
    }
    if (seen.has(dir)) return null;
    seen.add(dir);
    const candidate = path.join(dir, ".claude", "settings.json");
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // continue
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Deep-merge `src` into `dst` (mutating). Used only for same-scope fold-in. */
function deepMergeInto(dst: JsonObject, src: JsonObject): void {
  for (const [k, v] of Object.entries(src)) {
    const cur = dst[k];
    if (
      v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      cur &&
      typeof cur === "object" &&
      !Array.isArray(cur)
    ) {
      deepMergeInto(cur as JsonObject, v as JsonObject);
    } else {
      dst[k] = v;
    }
  }
}

export async function scanAllScopes(): Promise<ScopeLevel[]> {
  const home = os.homedir();

  const managedPath =
    "/Library/Application Support/ClaudeCode/managed-settings.json";
  const localPath = path.join(home, ".claude", "settings.local.json");
  const userPath = path.join(home, ".claude", "settings.json");
  const mcpPath = path.join(home, ".claude", ".mcp.json");
  const hooksPath = path.join(home, ".claude", "hooks", "hooks.json");

  const projectPath = await findProjectSettings(process.cwd());

  const results: ScopeLevel[] = [];

  // managed
  {
    const r = await safeReadJson(managedPath);
    results.push({ scope: "managed" satisfies Scope, path: managedPath, ...r });
  }

  // local
  {
    const r = await safeReadJson(localPath);
    results.push({ scope: "local", path: localPath, ...r });
  }

  // project
  if (projectPath) {
    const r = await safeReadJson(projectPath);
    results.push({ scope: "project", path: projectPath, ...r });
  } else {
    results.push({
      scope: "project",
      path: path.join(process.cwd(), ".claude", "settings.json"),
      raw: null,
      exists: false,
    });
  }

  // user — fold in .mcp.json and hooks/hooks.json
  {
    const base = await safeReadJson(userPath);
    const mcp = await safeReadJson(mcpPath);
    const hooks = await safeReadJson(hooksPath);
    let raw: JsonObject | null = base.raw;
    let error = base.error;

    if (mcp.exists && mcp.raw) {
      if (!raw) raw = {};
      const existing = (raw.mcpServers as JsonObject | undefined) ?? {};
      const folded: JsonObject = { ...existing };
      const mcpServers =
        (mcp.raw.mcpServers as JsonObject | undefined) ??
        (mcp.raw as JsonObject);
      deepMergeInto(folded, mcpServers);
      raw.mcpServers = folded;
    } else if (mcp.error) {
      error = error ? `${error}; ${mcp.error}` : mcp.error;
    }

    if (hooks.exists && hooks.raw) {
      if (!raw) raw = {};
      const existing = (raw.hooks as JsonObject | undefined) ?? {};
      const folded: JsonObject = { ...existing };
      deepMergeInto(folded, hooks.raw);
      raw.hooks = folded;
    } else if (hooks.error) {
      error = error ? `${error}; ${hooks.error}` : hooks.error;
    }

    results.push({
      scope: "user",
      path: userPath,
      raw,
      exists: base.exists || !!mcp.exists || !!hooks.exists,
      error,
      mtime: base.mtime,
    });
  }

  // defaults
  results.push({
    scope: "defaults",
    path: "<built-in>",
    raw: DEFAULTS_OBJECT,
    exists: true,
  });

  return results;
}

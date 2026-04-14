import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import type {
  Conflict,
  JsonObject,
  JsonValue,
  Scope,
  ScopeLevel,
} from "@/types";

function isPlainObject(v: unknown): v is JsonObject {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function eq(a: JsonValue | undefined, b: JsonValue | undefined): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

const PRECEDENCE_ORDER: Scope[] = [
  "defaults",
  "user",
  "project",
  "local",
  "managed",
];

export async function detectConflicts(
  scopes: ScopeLevel[],
): Promise<Conflict[]> {
  const conflicts: Conflict[] = [];
  const byScope = new Map<Scope, ScopeLevel>();
  for (const s of scopes) byScope.set(s.scope, s);

  // Top-level key conflicts across scopes
  const keys = new Set<string>();
  for (const s of scopes) {
    if (s.raw) for (const k of Object.keys(s.raw)) keys.add(k);
  }

  for (const key of keys) {
    if (key === "permissions" || key === "hooks" || key === "mcpServers")
      continue;
    const values: { scope: Scope; value: JsonValue }[] = [];
    for (const sc of PRECEDENCE_ORDER) {
      const sl = byScope.get(sc);
      if (sl?.raw && key in sl.raw) {
        values.push({ scope: sc, value: sl.raw[key] as JsonValue });
      }
    }
    if (values.length < 2) continue;
    const first = values[0].value;
    const differ = values.some((v) => !eq(v.value, first));
    if (differ) {
      const hasManaged = values.some((v) => v.scope === "managed");
      conflicts.push({
        key,
        scopes: values,
        severity: hasManaged ? "error" : "warn",
        message: `Key "${key}" differs across scopes`,
      });
    }
  }

  // enableAllProjectMcpServers true vs false contradiction
  {
    const values: { scope: Scope; value: JsonValue }[] = [];
    for (const s of scopes) {
      if (s.raw && "enableAllProjectMcpServers" in s.raw) {
        values.push({
          scope: s.scope,
          value: s.raw.enableAllProjectMcpServers as JsonValue,
        });
      }
    }
    const hasTrue = values.some((v) => v.value === true);
    const hasFalse = values.some((v) => v.value === false);
    if (hasTrue && hasFalse) {
      conflicts.push({
        key: "enableAllProjectMcpServers",
        scopes: values,
        severity: "error",
        message:
          "enableAllProjectMcpServers set to both true and false across scopes",
      });
    }
  }

  // Duplicate permission rules between settings.json (user) and settings.local.json
  {
    const user = byScope.get("user");
    const local = byScope.get("local");
    const up = isPlainObject(user?.raw?.permissions)
      ? (user!.raw!.permissions as JsonObject)
      : null;
    const lp = isPlainObject(local?.raw?.permissions)
      ? (local!.raw!.permissions as JsonObject)
      : null;
    if (up && lp) {
      for (const bucket of ["allow", "ask", "deny"] as const) {
        const uArr = Array.isArray(up[bucket]) ? (up[bucket] as string[]) : [];
        const lArr = Array.isArray(lp[bucket]) ? (lp[bucket] as string[]) : [];
        const dupes = uArr.filter((x) => lArr.includes(x));
        if (dupes.length > 0) {
          conflicts.push({
            key: `permissions.${bucket}`,
            scopes: [
              { scope: "user", value: dupes as unknown as JsonValue },
              { scope: "local", value: dupes as unknown as JsonValue },
            ],
            severity: "warn",
            message: `Duplicate ${bucket} rules in user + local: ${dupes.join(", ")}`,
          });
        }
      }
    }
  }

  // Hook command conflicts: same event+matcher in both settings.json.hooks
  // and hooks/hooks.json (user already folded these together in scanner —
  // detection here is best-effort on the merged user hooks).
  {
    const user = byScope.get("user");
    if (user?.raw && isPlainObject(user.raw.hooks)) {
      const seen = new Map<string, number>();
      const hooksObj = user.raw.hooks as JsonObject;
      for (const [event, val] of Object.entries(hooksObj)) {
        if (!Array.isArray(val)) continue;
        for (const entry of val) {
          if (!isPlainObject(entry)) continue;
          const matcher =
            typeof entry.matcher === "string" ? entry.matcher : "";
          const sig = `${event}::${matcher}`;
          seen.set(sig, (seen.get(sig) ?? 0) + 1);
        }
      }
      for (const [sig, count] of seen) {
        if (count > 1) {
          conflicts.push({
            key: `hooks.${sig}`,
            scopes: [{ scope: "user", value: count as unknown as JsonValue }],
            severity: "warn",
            message: `Hook ${sig} defined ${count} times`,
          });
        }
      }
    }
  }

  // Double-slash // pattern in permission rules (data bug)
  for (const s of scopes) {
    if (!s.raw || !isPlainObject(s.raw.permissions)) continue;
    const p = s.raw.permissions as JsonObject;
    for (const bucket of ["allow", "ask", "deny"] as const) {
      const arr = p[bucket];
      if (!Array.isArray(arr)) continue;
      const bad = (arr as unknown[]).filter(
        (x) => typeof x === "string" && x.includes("//"),
      ) as string[];
      if (bad.length > 0) {
        conflicts.push({
          key: `permissions.${bucket}`,
          scopes: [{ scope: s.scope, value: bad as unknown as JsonValue }],
          severity: "warn",
          message: `Double-slash pattern in ${bucket}: ${bad.join(", ")}`,
        });
      }
    }
  }

  // Orphaned hook scripts in ~/.claude/hooks/*.sh not referenced anywhere
  try {
    const hooksDir = path.join(os.homedir(), ".claude", "hooks");
    const files = await fs.readdir(hooksDir);
    const shFiles = files.filter((f) => f.endsWith(".sh"));
    const allText = scopes
      .map((s) => (s.raw ? JSON.stringify(s.raw) : ""))
      .join("\n");
    const orphans = shFiles.filter((f) => !allText.includes(f));
    if (orphans.length > 0) {
      conflicts.push({
        key: "hooks.orphans",
        scopes: [{ scope: "user", value: orphans as unknown as JsonValue }],
        severity: "warn",
        message: `Orphaned hook scripts: ${orphans.join(", ")}`,
      });
    }
  } catch {
    // no hooks dir — fine
  }

  return conflicts;
}

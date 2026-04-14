import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import type { JsonObject, JsonValue, PatchRequest, Scope } from "@/types";
import { SettingsSchema, validateBeforeWrite } from "@/lib/schema";

const ALLOWED_SCOPES: readonly Scope[] = [
  "managed",
  "local",
  "project",
  "user",
  "defaults",
] as const;

const SECRET_RE = /(Bearer\s+\S+|pvx_\S+|sk-[A-Za-z0-9_-]+|ghp_\S+|token)/i;

/** Mask anything that looks like a secret. Recursive on objects/arrays. */
export function redactSecrets(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === "string") {
    return SECRET_RE.test(obj) ? "***REDACTED***" : obj;
  }
  if (Array.isArray(obj)) return obj.map(redactSecrets);
  if (typeof obj === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (/token|secret|bearer|api[_-]?key/i.test(k) && typeof v === "string") {
        out[k] = "***REDACTED***";
      } else {
        out[k] = redactSecrets(v);
      }
    }
    return out;
  }
  return obj;
}

function scopeFilePath(scope: Scope): string {
  const home = os.homedir();
  switch (scope) {
    case "managed":
      return "/Library/Application Support/ClaudeCode/managed-settings.json";
    case "local":
      return path.join(home, ".claude", "settings.local.json");
    case "user":
      return path.join(home, ".claude", "settings.json");
    case "project":
      return path.join(process.cwd(), ".claude", "settings.json");
    case "defaults":
      throw Object.assign(new Error("Cannot write to defaults scope"), {
        code: "EINVAL",
      });
  }
}

function setDeep(
  root: JsonObject,
  keyPath: string,
  value: JsonValue,
): JsonObject {
  const parts = keyPath.split(".");
  const out: JsonObject = { ...root };
  let cur: JsonObject = out;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    const next = cur[p];
    if (next && typeof next === "object" && !Array.isArray(next)) {
      cur[p] = { ...(next as JsonObject) };
      cur = cur[p] as JsonObject;
    } else {
      const fresh: JsonObject = {};
      cur[p] = fresh;
      cur = fresh;
    }
  }
  cur[parts[parts.length - 1]] = value;
  return out;
}

/** Acquire an exclusive lockfile. Retries until timeout. */
async function acquireLock(
  lockPath: string,
  timeoutMs: number,
): Promise<() => Promise<void>> {
  const start = Date.now();
  while (true) {
    try {
      const fh = await fs.open(lockPath, "wx");
      await fh.close();
      return async () => {
        try {
          await fs.unlink(lockPath);
        } catch {
          // best effort
        }
      };
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      if (err.code !== "EEXIST") throw err;
      if (Date.now() - start >= timeoutMs) {
        throw Object.assign(new Error(`Lockfile busy: ${lockPath}`), {
          code: "ELOCKED",
        });
      }
      await new Promise((r) => setTimeout(r, 25));
    }
  }
}

export async function writeScope(
  scope: Scope,
  patch: PatchRequest,
): Promise<void> {
  if (!ALLOWED_SCOPES.includes(scope)) {
    throw Object.assign(new Error(`Invalid scope: ${scope}`), {
      code: "EINVAL",
    });
  }
  if (scope !== patch.scope) {
    throw Object.assign(
      new Error(`Scope mismatch: ${scope} vs ${patch.scope}`),
      {
        code: "EINVAL",
      },
    );
  }
  if (scope === "defaults") {
    throw Object.assign(new Error("Defaults scope is read-only"), {
      code: "EINVAL",
    });
  }

  const filePath = scopeFilePath(scope);
  const lockPath = `${filePath}.lock`;

  // Ensure parent dir exists (project/local/user scopes)
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
  } catch {
    // Ignore: permission errors will surface on the open below.
  }

  const release = await acquireLock(lockPath, 500).catch((e) => {
    throw Object.assign(
      new Error(`Config file is busy, try again: ${filePath}`),
      {
        code: (e as NodeJS.ErrnoException).code ?? "ELOCKED",
        path: filePath,
      },
    );
  });

  try {
    let current: JsonObject = {};
    try {
      const text = await fs.readFile(filePath, "utf8");
      const stripped = text.replace(/^\uFEFF/, "");
      if (stripped.trim().length > 0) {
        const parsed = JSON.parse(stripped) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          current = parsed as JsonObject;
        }
      }
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      if (err.code !== "ENOENT") {
        if (err.code === "EACCES" || err.code === "EPERM") {
          throw Object.assign(new Error(`Permission denied: ${filePath}`), {
            code: "EACCES",
            path: filePath,
          });
        }
        throw err;
      }
    }

    const patched = setDeep(current, patch.key, patch.value);
    const validated = validateBeforeWrite(SettingsSchema, patched);

    // Backup existing file if present
    try {
      await fs.access(filePath);
      const backupPath = `${filePath}.bak.${Date.now()}`;
      await fs.copyFile(filePath, backupPath);
    } catch {
      // No existing file — skip backup
    }

    const tmpPath = `${filePath}.tmp`;
    const serialized = JSON.stringify(validated, null, 2) + "\n";
    await fs.writeFile(tmpPath, serialized, { encoding: "utf8", mode: 0o644 });

    try {
      await fs.rename(tmpPath, filePath);
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      if (err.code === "EXDEV") {
        // cross-device — fall back to copy + unlink
        await fs.copyFile(tmpPath, filePath);
        await fs.unlink(tmpPath);
      } else if (err.code === "EACCES" || err.code === "EPERM") {
        throw Object.assign(new Error(`Permission denied: ${filePath}`), {
          code: "EACCES",
          path: filePath,
        });
      } else {
        throw err;
      }
    }
  } finally {
    await release();
  }
}

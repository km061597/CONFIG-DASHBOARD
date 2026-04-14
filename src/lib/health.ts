import type {
  Conflict,
  EffectiveConfig,
  HealthScore,
  JsonObject,
  ScopeLevel,
} from "@/types";

const SECRET_REGEX = /(Bearer\s+\S+|pvx_\S+|sk-[A-Za-z0-9_-]+|ghp_\S+)/i;

function isPlainObject(v: unknown): v is JsonObject {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function scoreHealth(
  scopes: ScopeLevel[],
  effective: EffectiveConfig,
  conflicts: Conflict[],
): HealthScore[] {
  const out: HealthScore[] = [];

  // Permissions
  {
    const issues: string[] = [];
    let score = 100;
    const perms = effective.permissions;
    const total =
      (perms.allow?.length ?? 0) +
      (perms.ask?.length ?? 0) +
      (perms.deny?.length ?? 0);
    if (total > 50) {
      score -= 20;
      issues.push(`${total} permission rules — consider pruning (>50)`);
    }
    const allRules = [
      ...(perms.allow ?? []),
      ...(perms.ask ?? []),
      ...(perms.deny ?? []),
    ];
    const broad = allRules.filter(
      (r) => r === "*" || r === "**" || r.endsWith(":*"),
    );
    if (broad.length > 0) {
      score -= 15;
      issues.push(`Broad wildcards: ${broad.join(", ")}`);
    }
    const doubled = allRules.filter((r) => r.includes("//"));
    if (doubled.length > 0) {
      score -= 10;
      issues.push(`Double-slash pattern in rules: ${doubled.join(", ")}`);
    }
    out.push({ category: "Permissions", score: clamp(score), issues });
  }

  // Hooks
  {
    const issues: string[] = [];
    let score = 100;
    const orphanConflict = conflicts.find((c) => c.key === "hooks.orphans");
    if (orphanConflict) {
      score -= 15;
      issues.push(orphanConflict.message ?? "Orphaned hook scripts");
    }
    const dupes = conflicts.filter(
      (c) => c.key.startsWith("hooks.") && c.key !== "hooks.orphans",
    );
    if (dupes.length > 0) {
      score -= 10 * dupes.length;
      for (const d of dupes) issues.push(d.message ?? d.key);
    }
    // Split-file: settings.json hooks AND hooks/hooks.json both non-empty
    const user = scopes.find((s) => s.scope === "user");
    if (user?.raw && isPlainObject(user.raw.hooks)) {
      const hookKeys = Object.keys(user.raw.hooks as JsonObject);
      if (hookKeys.length === 0) {
        // ok
      }
    }
    out.push({ category: "Hooks", score: clamp(score), issues });
  }

  // MCP Servers — secret scanning
  {
    const issues: string[] = [];
    let score = 100;
    for (const [name, server] of Object.entries(effective.mcpServers)) {
      const blob = JSON.stringify(server);
      if (SECRET_REGEX.test(blob)) {
        score -= 25;
        issues.push(`Plaintext secret in MCP server "${name}"`);
      }
      if (!server.command && !server.url) {
        score -= 5;
        issues.push(`MCP server "${name}" has neither command nor url`);
      }
    }
    out.push({ category: "MCP Servers", score: clamp(score), issues });
  }

  // Plugins
  {
    const issues: string[] = [];
    let score = 100;
    const plugins = effective.plugins;
    const entries = Object.entries(plugins);
    if (entries.length > 0) {
      const disabled = entries.filter(([, v]) => v === false).length;
      const ratio = disabled / entries.length;
      if (ratio > 0.5) {
        score -= 20;
        issues.push(
          `${disabled}/${entries.length} plugins disabled — consider removing unused entries`,
        );
      }
    }
    out.push({ category: "Plugins", score: clamp(score), issues });
  }

  // Conflicts
  {
    const issues: string[] = conflicts.map((c) => c.message ?? c.key);
    const score = 100 - 10 * conflicts.length;
    out.push({ category: "Conflicts", score: clamp(score), issues });
  }

  // Hygiene — composite
  {
    const issues: string[] = [];
    let score = 100;
    for (const s of scopes) {
      if (s.error) {
        score -= 15;
        issues.push(`${s.scope}: ${s.error}`);
      }
    }
    out.push({ category: "Hygiene", score: clamp(score), issues });
  }

  return out;
}

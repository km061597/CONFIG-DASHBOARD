import { z } from "zod";

export const ScopeSchema = z.enum([
  "managed",
  "local",
  "project",
  "user",
  "defaults",
]);

export const PermissionsSchema = z
  .object({
    allow: z.array(z.string()).optional(),
    ask: z.array(z.string()).optional(),
    deny: z.array(z.string()).optional(),
  })
  .passthrough();

export const HookEntrySchema = z.object({
  event: z.string(),
  matcher: z.string().optional(),
  command: z.string(),
});

export const McpServerSchema = z
  .object({
    command: z.string().optional(),
    args: z.array(z.string()).optional(),
    url: z.string().optional(),
    headers: z.record(z.string(), z.string()).optional(),
    description: z.string().optional(),
    env: z.record(z.string(), z.string()).optional(),
  })
  .passthrough();

export const McpConfigSchema = z
  .object({
    mcpServers: z.record(z.string(), McpServerSchema).optional(),
  })
  .passthrough();

// Root settings.json schema — permissive, passes through unknown keys
// so schema drift is safe.
export const SettingsSchema = z
  .object({
    permissions: PermissionsSchema.optional(),
    hooks: z.record(z.string(), z.unknown()).optional(),
    mcpServers: z.record(z.string(), McpServerSchema).optional(),
    enabledPlugins: z.record(z.string(), z.unknown()).optional(),
    env: z.record(z.string(), z.string()).optional(),
  })
  .passthrough();

export const PatchRequestSchema = z.object({
  scope: ScopeSchema,
  key: z.string().min(1),
  value: z.unknown(),
});

/**
 * Validate a data blob before writing to disk. Throws a friendly error on
 * failure with a human-readable message path.
 */
export function validateBeforeWrite<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join(".") || "<root>"}: ${i.message}`)
      .join("; ");
    throw new Error(`Validation failed: ${issues}`);
  }
  return result.data;
}

import { NextResponse } from "next/server";
import type { JsonValue, PatchRequest, Scope } from "@/types";
import { scanAllScopes } from "@/lib/scanner";
import { computeEffective } from "@/lib/effective";
import { detectConflicts } from "@/lib/conflicts";
import { scoreHealth } from "@/lib/health";
import { writeScope, redactSecrets } from "@/lib/writer";
import { PatchRequestSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const VALID_SCOPES = [
  "managed",
  "local",
  "project",
  "user",
  "defaults",
] as const;

function isValidScope(s: string): s is Scope {
  return (VALID_SCOPES as readonly string[]).includes(s);
}

export async function PATCH(
  req: Request,
  { params }: { params: { scope: string } },
): Promise<NextResponse> {
  if (!isValidScope(params.scope)) {
    return NextResponse.json({ error: "Invalid scope" }, { status: 400 });
  }
  const scope: Scope = params.scope;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = PatchRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid patch request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const patch: PatchRequest = {
    scope: parsed.data.scope,
    key: parsed.data.key,
    value: parsed.data.value as JsonValue,
  };

  try {
    await writeScope(scope, patch);
  } catch (err) {
    const e = err as NodeJS.ErrnoException & { message?: string };
    const code = e?.code ?? "";
    const msg = e?.message ?? "Write failed";

    if (code === "EACCES" || code === "EPERM") {
      return NextResponse.json({ error: msg }, { status: 403 });
    }
    if (code === "EBUSY" || code === "ELOCKED" || /lock/i.test(msg)) {
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    if (code === "EINVAL" || /valid/i.test(msg)) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  try {
    const scopes = await scanAllScopes();
    const effective = computeEffective(scopes);
    const conflicts = await detectConflicts(scopes);
    const health = scoreHealth(scopes, effective, conflicts);
    const body = redactSecrets({ scopes, effective, conflicts, health });
    return NextResponse.json(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Rescan failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

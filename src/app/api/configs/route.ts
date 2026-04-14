import { NextResponse } from "next/server";
import { scanAllScopes } from "@/lib/scanner";
import { computeEffective } from "@/lib/effective";
import { detectConflicts } from "@/lib/conflicts";
import { scoreHealth } from "@/lib/health";
import { redactSecrets } from "@/lib/writer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  try {
    const scopes = await scanAllScopes();
    const effective = computeEffective(scopes);
    const conflicts = await detectConflicts(scopes);
    const health = scoreHealth(scopes, effective, conflicts);

    const body = redactSecrets({ scopes, effective, conflicts, health });
    return NextResponse.json(body);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown scanner error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

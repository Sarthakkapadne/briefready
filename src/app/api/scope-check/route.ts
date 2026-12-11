import { NextRequest, NextResponse } from "next/server";
import { checkScopeCreep } from "../../../lib/pipeline/stageR";
import { ScopeCheckInputSchema } from "../../../lib/schema";
import { checkRateLimit, getClientKey } from "../../../lib/security/rate-limit";
import { readBoundedJson } from "../../../lib/security/request-guard";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientKey(req), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const bodyResult = await readBoundedJson(req, 262_144);
  if (!bodyResult.ok) return bodyResult.response;
  const body = bodyResult.data;

  const parsed = ScopeCheckInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid scope check payload." },
      { status: 400 }
    );
  }

  const result = checkScopeCreep(parsed.data.session, parsed.data.laterMessage);
  return NextResponse.json({ result });
}

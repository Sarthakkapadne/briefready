import { NextRequest, NextResponse } from "next/server";
import { GOLDEN_SET } from "../../../lib/eval/golden-set";
import { runGoldenEvaluation } from "../../../lib/eval/runner";
import { checkRateLimit, getClientKey } from "../../../lib/security/rate-limit";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientKey(req), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const summary = await runGoldenEvaluation(GOLDEN_SET);
    return NextResponse.json({ summary });
  } catch {
    return NextResponse.json(
      { error: "Golden evaluation failed." },
      { status: 500 }
    );
  }
}

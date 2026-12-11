import { NextRequest, NextResponse } from "next/server";
import { runReplyLoop } from "../../../lib/pipeline/stageR";
import { ReplyRequestInputSchema } from "../../../lib/schema";
import { checkRateLimit, getClientKey } from "../../../lib/security/rate-limit";
import { readBoundedJson } from "../../../lib/security/request-guard";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientKey(req), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const bodyResult = await readBoundedJson(req, 262_144);
  if (!bodyResult.ok) return bodyResult.response;
  const body = bodyResult.data;

  const parsed = ReplyRequestInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid reply payload." },
      { status: 400 }
    );
  }

  try {
    const version = await runReplyLoop(parsed.data.session, parsed.data.replyText);
    return NextResponse.json({ version });
  } catch {
    return NextResponse.json(
      { error: "Failed to process client reply." },
      { status: 500 }
    );
  }
}

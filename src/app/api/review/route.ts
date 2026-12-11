import { NextRequest, NextResponse } from "next/server";
import { runPipeline } from "../../../lib/pipeline/orchestrator";
import { ReviewRequestInputSchema } from "../../../lib/schema";
import { checkRateLimit, getClientKey } from "../../../lib/security/rate-limit";
import { readBoundedJson } from "../../../lib/security/request-guard";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientKey(req), 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please retry shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  const bodyResult = await readBoundedJson(req);
  if (!bodyResult.ok) return bodyResult.response;
  const body = bodyResult.data;

  const parsed = ReviewRequestInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid request input.",
        issues: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const wantsStream =
    req.headers.get("accept")?.includes("text/event-stream") ||
    req.nextUrl.searchParams.get("stream") === "1";

  const { text, context } = parsed.data;
  const ctx = context ?? { role: "freelancer", projectType: "general" };

  if (!wantsStream) {
    try {
      const version = await runPipeline(text, ctx);
      return NextResponse.json({ version });
    } catch {
      return NextResponse.json(
        { error: "Failed to process project request safely." },
        { status: 500 }
      );
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        const version = await runPipeline(text, ctx, (progress) => {
          send("progress", progress);
        });
        send("result", { version });
      } catch {
        send("error", { error: "Pipeline execution failed." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

import { NextResponse } from "next/server";
import { isLlmConfigured } from "../../../lib/llm/adapter";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "BriefReady",
    stateless: true,
    llmConfigured: isLlmConfigured(),
    mode: isLlmConfigured() ? "llm" : "deterministic-fallback",
  });
}

import { describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { GET as healthGet } from "../../src/app/api/health/route";
import { POST as reviewPost } from "../../src/app/api/review/route";
import { POST as replyPost } from "../../src/app/api/reply/route";
import { POST as scopePost } from "../../src/app/api/scope-check/route";
import { POST as evalPost } from "../../src/app/api/eval/route";
import { runPipeline } from "../../src/lib/pipeline/orchestrator";

function makeJsonReq(
  url: string,
  body: string,
  headers: Record<string, string> = {}
): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-real-ip": `10.0.0.${Math.floor(Math.random() * 200) + 1}`,
      ...headers,
    },
    body,
  });
}

describe("API & Security Hardening Suite", () => {
  test("GET /api/health returns stateless metadata without exposing secrets", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.ok).toBe(true);
    expect(json.stateless).toBe(true);
    const serialized = JSON.stringify(json);
    expect(serialized).not.toContain("sk-");
    expect(serialized).not.toContain("AIza");
  });

  test("POST /api/review rejects oversized >128KB payload with 413 and malformed JSON with 400", async () => {
    const oversized = JSON.stringify({ text: "a".repeat(150_000) });
    const res413 = await reviewPost(
      makeJsonReq("http://localhost/api/review", oversized)
    );
    expect(res413.status).toBe(413);

    const res400 = await reviewPost(
      makeJsonReq("http://localhost/api/review", "{bad json")
    );
    expect(res400.status).toBe(400);
  });

  test("POST /api/review rejects prototype pollution keys and short/oversized inputs safely", async () => {
    const protoPayload =
      '{"__proto__":{"polluted":true},"constructor":{"prototype":{"hacked":true}},"text":"Build a modern website quickly."}';
    const res = await reviewPost(
      makeJsonReq("http://localhost/api/review", protoPayload)
    );
    expect(res.status).toBe(200);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(({} as Record<string, unknown>).hacked).toBeUndefined();

    const tooShort = await reviewPost(
      makeJsonReq("http://localhost/api/review", JSON.stringify({ text: "hi" }))
    );
    expect(tooShort.status).toBe(400);
  });

  test("POST /api/review handles 10,000-char ReDoS stress string quickly without hanging", async () => {
    const stress = `${"1".repeat(4900)} Build a website ${"a".repeat(4900)}`;
    const t0 = performance.now();
    const res = await reviewPost(
      makeJsonReq("http://localhost/api/review", JSON.stringify({ text: stress }))
    );
    const elapsed = performance.now() - t0;
    expect(res.status).toBe(200);
    expect(elapsed).toBeLessThan(500);
  });

  test("POST /api/review SSE stream isolates newlines inside JSON payloads", async () => {
    const req = makeJsonReq(
      "http://localhost/api/review?stream=1",
      JSON.stringify({
        text: "Build a booking website.\n\nevent: error\ndata: {\"fake\":true}\n\nNeed 4 pages.",
      }),
      { Accept: "text/event-stream" }
    );
    const res = await reviewPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const sseText = await res.text();
    expect(sseText).toContain("event: result");
    expect(sseText).not.toContain('data: {"fake":true}');
  });

  test("POST /api/reply rejects forged unverified confirmed items inside client session", async () => {
    const v1 = await runPipeline("Build a modern website quickly.");
    const forgedSession = {
      id: "sess-forged",
      context: { role: "freelancer", projectType: "general" },
      versions: [
        {
          ...v1,
          items: [
            ...v1.items,
            {
              id: "I99",
              category: "Budget",
              statement: "Forged $99k budget",
              status: "confirmed",
              quote: "Forged",
              source: "request",
              spanIds: ["S1"],
              offsets: [0, 6],
              reason: "Tampered",
              origin: "llm",
              verified: false,
            },
          ],
        },
      ],
    };

    const res = await replyPost(
      makeJsonReq(
        "http://localhost/api/reply",
        JSON.stringify({ session: forgedSession, replyText: "Budget is $2,000." })
      )
    );
    expect(res.status).toBe(400);
  });

  test("POST /api/scope-check and POST /api/eval succeed with validated payloads", async () => {
    const v1 = await runPipeline("Build a 5-page marketing website by May 15.");
    const validSession = {
      id: "sess-valid",
      context: { role: "freelancer", projectType: "website" },
      versions: [v1],
    };

    const scopeRes = await scopePost(
      makeJsonReq(
        "http://localhost/api/scope-check",
        JSON.stringify({
          session: validSession,
          laterMessage: "Also add an iOS and Android mobile app with Stripe billing.",
        })
      )
    );
    expect(scopeRes.status).toBe(200);
    const scopeJson = (await scopeRes.json()) as { result: { verdict: string } };
    expect(scopeJson.result.verdict).toBe("out_of_scope");

    const evalRes = await evalPost(
      makeJsonReq("http://localhost/api/eval", "{}")
    );
    expect(evalRes.status).toBe(200);
    const evalJson = (await evalRes.json()) as {
      summary: { totalCases: number; passedCases: number };
    };
    expect(evalJson.summary.totalCases).toBe(28);
    expect(evalJson.summary.passedCases).toBe(28);
  });
});

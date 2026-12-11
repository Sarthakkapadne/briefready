import { createHash } from "node:crypto";
import { z } from "zod";

export interface LlmCallOptions<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  cacheKeyPrefix?: string;
  timeoutMs?: number;
  preferFastModel?: boolean;
}

export interface LlmCallResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  cached?: boolean;
}

const MAX_CACHE_ENTRIES = 100;
const responseCache = new Map<string, unknown>();

export function escapeDelimiterTags(text: string): string {
  return text.replace(/<\/?(request|system|assistant|prompt)>/gi, (m) =>
    m.replace("<", "&lt;").replace(">", "&gt;")
  );
}

export function isLlmConfigured(): boolean {
  return Boolean(
    process.env.OPENAI_API_KEY?.trim() ||
      process.env.ANTHROPIC_API_KEY?.trim() ||
      process.env.GEMINI_API_KEY?.trim()
  );
}

export function repairJsonText(raw: string): string {
  let cleaned = raw.trim();
  // Remove markdown code fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  // Extract first JSON object or array
  const firstObj = cleaned.indexOf("{");
  const firstArr = cleaned.indexOf("[");
  let start = -1;
  let endChar = "}";
  if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
    start = firstObj;
    endChar = "}";
  } else if (firstArr !== -1) {
    start = firstArr;
    endChar = "]";
  }
  if (start !== -1) {
    const lastEnd = cleaned.lastIndexOf(endChar);
    if (lastEnd > start) {
      cleaned = cleaned.slice(start, lastEnd + 1);
    }
  }
  // Remove trailing commas before closing brackets/braces
  cleaned = cleaned.replace(/,\s*([}\]])/g, "$1");
  return cleaned;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callProvider(
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  preferFastModel = false
): Promise<string> {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (openaiKey) {
    const baseUrl = (
      process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
    ).replace(/\/$/, "");
    const model = process.env.LLM_MODEL?.trim() || "gpt-4o-mini";
    const res = await fetchWithTimeout(
      `${baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      },
      timeoutMs
    );
    if (!res.ok) throw new Error(`OpenAI API HTTP ${res.status}`);
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return json.choices?.[0]?.message?.content ?? "";
  }

  if (anthropicKey) {
    const model = process.env.LLM_MODEL?.trim() || "claude-3-5-haiku-latest";
    const res = await fetchWithTimeout(
      "https://api.anthropic.com/v1/messages",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 2048,
          temperature: 0,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      },
      timeoutMs
    );
    if (!res.ok) throw new Error(`Anthropic API HTTP ${res.status}`);
    const json = (await res.json()) as {
      content?: { text?: string }[];
    };
    return json.content?.[0]?.text ?? "";
  }

  if (geminiKey) {
    const configured = process.env.LLM_MODEL?.trim();
    const primary =
      configured || "gemini-3.5-flash-lite";
    const candidates =
      primary === "gemini-3.5-flash"
        ? ["gemini-3.5-flash", "gemini-3.5-flash-lite"]
        : [primary];

    let lastStatus = 0;
    for (const model of candidates) {
      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey,
          },
          body: JSON.stringify({
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
            },
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          }),
        },
        timeoutMs
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        return json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      }
      lastStatus = res.status;
      if (res.status !== 429 && res.status !== 503) {
        throw new Error(`Gemini API HTTP ${res.status}`);
      }
    }
    throw new Error(`Gemini API HTTP ${lastStatus}`);
  }

  throw new Error("No LLM provider configured");
}

export async function callStructuredLlm<T>(
  opts: LlmCallOptions<T>
): Promise<LlmCallResult<T>> {
  if (!isLlmConfigured()) {
    return { ok: false, error: "LLM not configured" };
  }

  const hash = createHash("sha256")
    .update(`${opts.cacheKeyPrefix ?? ""}|${opts.systemPrompt}|${opts.userPrompt}`)
    .digest("hex");

  if (responseCache.has(hash)) {
    const cachedVal = opts.schema.safeParse(responseCache.get(hash));
    if (cachedVal.success) {
      return { ok: true, data: cachedVal.data, cached: true };
    }
  }

  const timeoutMs = opts.timeoutMs ?? 20_000;
  const attempts = [
    opts.userPrompt,
    `${opts.userPrompt}\n\nIMPORTANT: Output ONLY valid JSON matching the requested schema. No commentary.`,
  ];

  for (const prompt of attempts) {
    try {
      const raw = await callProvider(
        opts.systemPrompt,
        prompt,
        timeoutMs,
        Boolean(opts.preferFastModel)
      );
      const repaired = repairJsonText(raw);
      const parsedJson = JSON.parse(repaired);
      const validated = opts.schema.safeParse(parsedJson);
      if (validated.success) {
        if (responseCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = responseCache.keys().next().value;
          if (oldestKey) responseCache.delete(oldestKey);
        }
        responseCache.set(hash, validated.data);
        return { ok: true, data: validated.data };
      }
    } catch {
      // Retry once with simplified prompt
    }
  }

  return { ok: false, error: "LLM call failed or returned invalid JSON" };
}

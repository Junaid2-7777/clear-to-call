import { z } from "zod";

/**
 * Thin client for Adaption Labs' OpenAI-compatible Chat Completions endpoint.
 *
 * Why plain fetch instead of an SDK: Adaption only ships a Python SDK, and the
 * request is small. One function, no hidden behaviour, easy to read.
 *
 * Every call asks for JSON that matches a Zod schema. If the model returns
 * something invalid we retry once and tell it what was wrong.
 */

const BASE_URL = process.env.ADAPTION_BASE_URL || "https://api.prod.adaptionlabs.ai/api/v1";

export const MODELS = {
  strong: process.env.MODEL_STRONG || "qwen3.5-397b",
  fast: process.env.MODEL_FAST || "qwen3.5-397b",
};

/** Thinking budget for the per-resume scoring call. "none" by default: thinking made screening ~3x slower
 *  (≈100s per resume) without better tier agreement in docs/model-bakeoff.md. */
export const SCREEN_REASONING = (process.env.SCREEN_REASONING || "none") as Reasoning;

export type LLMUsage = { model: string; latencyMs: number; promptTokens: number; completionTokens: number };

type Message = { role: "system" | "user" | "assistant"; content: string };

export class LLMError extends Error {}

/** Some endpoints reject strict json_schema; remember that and fall back to json_object. */
let jsonSchemaUnsupported = false;

export type Reasoning = "none" | "low" | "medium" | "high";

async function chat(
  model: string,
  messages: Message[],
  responseFormat: Record<string, unknown>,
  maxTokens: number,
  reasoning: Reasoning,
): Promise<{ content: string; usage: LLMUsage }> {
  const key = process.env.ADAPTION_API_KEY;
  if (!key) throw new LLMError("ADAPTION_API_KEY is not set. Add it to .env.");

  const started = Date.now();
  const body = JSON.stringify({
    model,
    messages,
    temperature: 0.1,
    // Reasoning models spend tokens thinking before they answer: budget for both.
    max_tokens: reasoning === "none" ? maxTokens : maxTokens + 8000,
    reasoning_effort: reasoning,
    response_format: responseFormat,
  });

  // Retry rate limits (429) and transient server errors with backoff. Adaption's 429 says
  // "retry after N seconds"; we honour that, capped so a request can't outlive the function.
  let res: Response | null = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body,
      // Two calls run back to back inside one 300s function, so each must finish well within half of it.
      signal: AbortSignal.timeout(140_000),
    });
    if (res.ok || !(res.status === 429 || res.status >= 500) || attempt === 3) break;
    const text = await res.text().catch(() => "");
    const after = Number(text.match(/retry after (\d+)/i)?.[1] ?? res.headers.get("retry-after") ?? 0);
    const waitMs = Math.min(after ? after * 1000 : 4000 * 2 ** attempt, 45_000) + Math.random() * 1500;
    await new Promise((r) => setTimeout(r, waitMs));
  }

  if (!res || !res.ok) {
    const text = res ? await res.text().catch(() => "") : "";
    const err = new LLMError(`Adaption API ${res?.status}: ${text.slice(0, 400)}`);
    (err as LLMError & { status?: number }).status = res?.status;
    throw err;
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "";
  return {
    content,
    usage: {
      model,
      latencyMs: Date.now() - started,
      promptTokens: data?.usage?.prompt_tokens ?? 0,
      completionTokens: data?.usage?.completion_tokens ?? 0,
    },
  };
}

/** Open-weight models sometimes wrap JSON in <think> blocks or code fences. */
export function extractJSON(raw: string): unknown {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in the model output.");
  return JSON.parse(text.slice(start, end + 1));
}

function jsonSchemaFor(schema: z.ZodType): Record<string, unknown> {
  const js = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  delete js.$schema;
  return js;
}

/**
 * Call the model and get back a value that satisfies `schema`.
 * - Asks for json_schema output (falls back to json_object + schema in the prompt).
 * - Validates with Zod; on failure retries once with the validation error.
 */
export async function callJSON<T extends z.ZodType>(opts: {
  model: string;
  system: string;
  user: string;
  schema: T;
  name: string;
  maxTokens?: number;
  /** How much the model may think before answering. "none" is fastest. */
  reasoning?: Reasoning;
}): Promise<{ data: z.infer<T>; usage: LLMUsage }> {
  const { model, system, user, schema, name, maxTokens = 4000, reasoning = "none" } = opts;
  const jsonSchema = jsonSchemaFor(schema);

  const schemaHint = `\n\nReturn ONLY a JSON object matching this JSON Schema (no prose, no code fences):\n${JSON.stringify(jsonSchema)}`;
  const messages: Message[] = [
    { role: "system", content: system + schemaHint },
    { role: "user", content: user },
  ];

  const format = () =>
    jsonSchemaUnsupported
      ? { type: "json_object" }
      : { type: "json_schema", json_schema: { name, schema: jsonSchema, strict: true } };

  let lastError = "";
  let totalLatency = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    let result;
    try {
      result = await chat(model, messages, format(), maxTokens, reasoning);
    } catch (e) {
      const status = (e as { status?: number }).status;
      // Fall back to json_object only when the 400 is about structured output itself,
      // so an unrelated bad request doesn't downgrade every later call on this instance.
      if (status === 400 && !jsonSchemaUnsupported && /response_format|json_schema|schema/i.test((e as Error).message)) {
        jsonSchemaUnsupported = true;
        result = await chat(model, messages, format(), maxTokens, reasoning);
      } else {
        throw e;
      }
    }
    totalLatency += result.usage.latencyMs;

    try {
      const parsed = schema.safeParse(extractJSON(result.content));
      if (parsed.success) {
        return { data: parsed.data, usage: { ...result.usage, latencyMs: totalLatency } };
      }
      lastError = parsed.error.issues
        .slice(0, 8)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (e) {
      lastError = (e as Error).message;
    }

    messages.push({ role: "assistant", content: result.content.slice(0, 6000) });
    messages.push({
      role: "user",
      content: `Your last output failed validation: ${lastError}. Return the corrected JSON object only.`,
    });
  }
  throw new LLMError(`Model output for "${name}" failed validation twice: ${lastError}`);
}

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
  fast: process.env.MODEL_FAST || "glm-5.3-flash",
};

export type LLMUsage = { model: string; latencyMs: number; promptTokens: number; completionTokens: number };

type Message = { role: "system" | "user" | "assistant"; content: string };

export class LLMError extends Error {}

/** Some endpoints reject strict json_schema; remember that and fall back to json_object. */
let jsonSchemaUnsupported = false;

async function chat(
  model: string,
  messages: Message[],
  responseFormat: Record<string, unknown>,
  maxTokens: number,
): Promise<{ content: string; usage: LLMUsage }> {
  const key = process.env.ADAPTION_API_KEY;
  if (!key) throw new LLMError("ADAPTION_API_KEY is not set. Add it to .env.");

  const started = Date.now();
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.1,
      max_tokens: maxTokens,
      response_format: responseFormat,
    }),
    signal: AbortSignal.timeout(110_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const err = new LLMError(`Adaption API ${res.status}: ${body.slice(0, 400)}`);
    (err as LLMError & { status?: number }).status = res.status;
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
}): Promise<{ data: z.infer<T>; usage: LLMUsage }> {
  const { model, system, user, schema, name, maxTokens = 4000 } = opts;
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
      result = await chat(model, messages, format(), maxTokens);
    } catch (e) {
      const status = (e as { status?: number }).status;
      // A 400 on the first try usually means json_schema isn't supported for this model.
      if (status === 400 && !jsonSchemaUnsupported) {
        jsonSchemaUnsupported = true;
        result = await chat(model, messages, format(), maxTokens);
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

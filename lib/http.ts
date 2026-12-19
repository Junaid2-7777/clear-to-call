import { Rate } from "./models";

export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });

/** Turn thrown errors into a friendly JSON error. */
export function errorResponse(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(e);
  return fail(msg, 500);
}

/**
 * Newline-delimited JSON stream: lets one request report live progress
 * ({"step":"scoring"}) and then the final result ({"done":true,...}).
 */
export function ndjson(run: (send: (obj: unknown) => void) => Promise<void>) {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      try {
        await run(send);
      } catch (e) {
        console.error(e);
        send({ error: e instanceof Error ? e.message : String(e) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

/** Fixed-window limit per IP, stored in Mongo (TTL index cleans up). Returns false when over the limit. */
export async function allow(req: Request, bucket: string, limit: number, windowMinutes: number) {
  const win = Math.floor(Date.now() / (windowMinutes * 60_000));
  const key = `${bucket}:${clientIp(req)}:${win}`;
  const doc = await Rate.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + windowMinutes * 60_000) } },
    { upsert: true, new: true },
  ).lean<{ count: number }>();
  return (doc?.count ?? 0) <= limit;
}

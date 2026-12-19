import { Rate } from "./models";

export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });

/** Turn a thrown error into a message a recruiter can act on (provider details stay in the server log). */
export function friendlyError(e: unknown): { message: string; status: number } {
  const msg = e instanceof Error ? e.message : String(e);
  if (/\b429\b|rate limit/i.test(msg)) return { message: "The AI model is busy right now. Wait a minute and try again.", status: 503 };
  if (/timeout|aborted/i.test(msg)) return { message: "The AI model took too long to answer. Try again.", status: 504 };
  if (/Adaption API \d{3}/.test(msg)) return { message: "The AI model returned an error. Try again in a moment.", status: 502 };
  return { message: msg.slice(0, 300), status: 500 };
}

export function errorResponse(e: unknown) {
  console.error(e);
  const { message, status } = friendlyError(e);
  return fail(message, status);
}

/**
 * Newline-delimited JSON stream: lets one request report live progress
 * ({"step":"scoring"}) and then the final result ({"done":true,...}).
 */
export function ndjson(run: (send: (obj: unknown) => void) => Promise<void>) {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // If the browser goes away mid-run (refresh, closed tab), keep working and save the result:
      // a failed enqueue must not turn a good screening into an error.
      let open = true;
      const send = (obj: unknown) => {
        if (!open) return;
        try {
          controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
        } catch {
          open = false;
        }
      };
      try {
        await run(send);
      } catch (e) {
        console.error(e);
        send({ error: friendlyError(e).message });
      } finally {
        try {
          controller.close();
        } catch {
          // already closed by the client
        }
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
    { upsert: true, returnDocument: "after" },
  ).lean<{ count: number }>();
  return (doc?.count ?? 0) <= limit;
}

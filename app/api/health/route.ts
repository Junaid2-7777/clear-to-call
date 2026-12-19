import { db } from "@/lib/db";
import { MODELS } from "@/lib/llm";

/** Quick deployment check: is the database reachable and is the LLM key configured? */
export async function GET() {
  let database = "ok";
  try {
    const m = await db();
    await m.connection.db?.admin().ping();
  } catch (e) {
    database = e instanceof Error ? e.message : "error";
  }
  return Response.json({
    database,
    llmKeyConfigured: Boolean(process.env.ADAPTION_API_KEY),
    models: MODELS,
  });
}

/**
 * Smoke test for the Adaption API: lists models, then makes one structured-output call per model.
 *   npm run smoke                 (uses MODEL_STRONG and MODEL_FAST)
 *   npm run smoke -- qwen3.5-397b glm-5.3-flash
 */
import "dotenv/config";
import { z } from "zod";
import { callJSON, MODELS } from "../lib/llm";

async function main() {
  const base = process.env.ADAPTION_BASE_URL || "https://api.prod.adaptionlabs.ai/api/v1";
  const res = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${process.env.ADAPTION_API_KEY}` } });
  console.log("GET /models", res.status);
  if (res.ok) {
    const data = await res.json();
    console.log((data.data ?? data).map((m: { id: string }) => m.id).join("\n"));
  } else console.log(await res.text());

  const models = process.argv.slice(2).length ? process.argv.slice(2) : [MODELS.strong, MODELS.fast];
  const schema = z.object({ city: z.string(), country: z.string(), population_millions: z.number() });
  for (const model of models) {
    try {
      const r = await callJSON({
        model,
        system: "You answer with facts as JSON.",
        user: "Give the largest city in Texas and its approximate population.",
        schema,
        name: "city_fact",
        maxTokens: 400,
      });
      console.log(`\n${model}: OK in ${r.usage.latencyMs} ms`, r.data);
    } catch (e) {
      console.log(`\n${model}: FAILED`, (e as Error).message);
    }
  }
}
main();

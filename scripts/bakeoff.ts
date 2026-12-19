/**
 * Model bake-off: screen a few labelled sample resumes with different models / thinking budgets and
 * compare JSON validity, evidence verification, tier agreement and latency. Results → docs/model-bakeoff.md
 *
 *   npm run bakeoff -- 01 04 08 10 11 16
 */
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { extractResumeText } from "../lib/parse";
import { screenText } from "../lib/pipeline/screen";
import { scoreScreening, TIER_LABEL } from "../lib/scoring";
import type { Reasoning } from "../lib/llm";
import { DEMO_SCORECARD, DEMO_TITLE } from "../data/demo";
import { FILES_DIR, loadSamples } from "./make-samples";

mongoose.set("bufferCommands", false); // no DB here: skip the cache instantly

const CONFIGS: { model: string; reasoning: Reasoning }[] = [
  { model: "qwen3.5-397b", reasoning: "none" },
  { model: "qwen3.5-397b", reasoning: "low" },
  { model: "glm-5.2", reasoning: "none" },
  { model: "glm-5.3-flash", reasoning: "none" },
];

async function main() {
  const picks = process.argv.slice(2);
  const samples = loadSamples().filter((s) => !picks.length || picks.some((p) => s.file.startsWith(p)));
  const lines: string[] = [];
  const summary: string[] = [];
  for (const cfg of CONFIGS) {
    let ok = 0, agree = 0, quotes = 0, verified = 0, ms = 0;
    const per: string[] = [];
    await Promise.all(
      samples.map(async (s) => {
        const bytes = readFileSync(path.join(FILES_DIR, s.file));
        const text = await extractResumeText(s.file, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        const t0 = Date.now();
        try {
          const out = await screenText({ text, roleTitle: DEMO_TITLE, scorecard: DEMO_SCORECARD, screenModel: cfg.model, screenReasoning: cfg.reasoning });
          const took = Date.now() - t0;
          ms += took;
          ok++;
          const r = scoreScreening(out.screening, DEMO_SCORECARD);
          if (r.tier === s.expectedTier) agree++;
          const ev = [...out.screening.criteria.flatMap((c) => c.evidence), ...out.screening.knockouts.flatMap((k) => k.evidence)];
          quotes += ev.length;
          verified += ev.filter((e) => e.verified !== "none").length;
          per.push(`${s.file}: expected ${TIER_LABEL[s.expectedTier]}, got ${TIER_LABEL[r.tier]} (${r.score}) in ${(took / 1000).toFixed(1)}s`);
        } catch (e) {
          per.push(`${s.file}: FAILED ${(e as Error).message.slice(0, 120)}`);
        }
      }),
    );
    const row = `| \`${cfg.model}\` | ${cfg.reasoning} | ${ok}/${samples.length} | ${agree}/${samples.length} | ${quotes ? Math.round((verified / quotes) * 100) : 0}% | ${ok ? (ms / ok / 1000).toFixed(1) : "-"}s |`;
    summary.push(row);
    lines.push(`### ${cfg.model} (reasoning: ${cfg.reasoning})`, ...per.sort().map((p) => `- ${p}`), "");
    console.log(row);
  }
  const md = `# Model bake-off\n\nScreening ${samples.length} labelled sample resumes (${samples.map((s) => s.file.slice(0, 2)).join(", ")}) for *${DEMO_TITLE}*. Extraction model fixed.\n\n| Model | Thinking | Valid JSON | Tier agreement | Quotes verified | Avg time |\n|---|---|---|---|---|---|\n${summary.join("\n")}\n\n${lines.join("\n")}\n`;
  writeFileSync(path.resolve(__dirname, "../docs/model-bakeoff.md"), md);
  console.log("\nWritten docs/model-bakeoff.md");
}
main().finally(() => mongoose.disconnect());

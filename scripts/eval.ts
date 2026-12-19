/**
 * Eval: run the real pipeline on the labelled sample set and compare with the expected tiers.
 * Results are cached by resume + scorecard, so after `npm run seed` this is fast and free.
 * Writes docs/eval-results.md.
 *
 *   npm run eval
 */
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { db } from "../lib/db";
import { extractResumeText } from "../lib/parse";
import { screenText } from "../lib/pipeline/screen";
import { rankPool, TIER_LABEL, TIER_ORDER } from "../lib/scoring";
import { MODELS } from "../lib/llm";
import { DEMO_SCORECARD, DEMO_TITLE } from "../data/demo";
import { FILES_DIR, loadSamples, type SampleResume } from "./make-samples";
import type { CandidateDTO } from "../lib/types";

async function pool<T>(items: T[], limit: number, run: (t: T) => Promise<void>) {
  const q = [...items];
  await Promise.all(Array.from({ length: limit }, async () => { while (q.length) await run(q.shift()!); }));
}

async function main() {
  try {
    await db();
  } catch {
    console.log("(no database: running without the result cache)");
  }
  const samples = loadSamples();
  const bySample = new Map<string, SampleResume>(samples.map((s) => [s.file, s]));
  const cands: CandidateDTO[] = [];
  const latencies: number[] = [];

  await pool(samples, 4, async (s) => {
    const bytes = readFileSync(path.join(FILES_DIR, s.file));
    const text = await extractResumeText(s.file, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const t0 = Date.now();
    const out = await screenText({ text, roleTitle: DEMO_TITLE, scorecard: DEMO_SCORECARD });
    if (!out.llm.cached) latencies.push(Date.now() - t0);
    cands.push({
      _id: s.file, roleId: "eval", fileName: s.file, status: "done", error: null, text, createdAt: "",
      redactedText: out.redactedText, criteriaHash: out.criteriaHash, profile: out.profile, screening: out.screening,
      keywordHits: out.keywordHits, injectionMatches: out.injectionMatches, llm: out.llm,
    });
    process.stdout.write(".");
  });
  console.log();

  const ranked = rankPool(cands, DEMO_SCORECARD);
  const rows = ranked
    .map((r) => ({ r, s: bySample.get(r.candidate.fileName)! }))
    .sort((a, b) => a.s.file.localeCompare(b.s.file));

  const dist = (a: string, b: string) => Math.abs(TIER_ORDER.indexOf(a as never) - TIER_ORDER.indexOf(b as never));
  const exact = rows.filter(({ r, s }) => r.result.tier === s.expectedTier).length;
  const withinOne = rows.filter(({ r, s }) => dist(r.result.tier, s.expectedTier) <= 1).length;
  const expDeclined = rows.filter(({ s }) => s.expectedTier === "declined");
  const gotDeclined = rows.filter(({ r }) => r.result.tier === "declined");
  const tp = expDeclined.filter(({ r }) => r.result.tier === "declined").length;
  const quotes = ranked.flatMap((r) => [
    ...r.candidate.screening!.criteria.flatMap((c) => c.evidence),
    ...r.candidate.screening!.knockouts.flatMap((k) => k.evidence),
  ]);
  const verified = quotes.filter((q) => q.verified !== "none").length;
  const injection = rows.filter(({ s }) => s.hiddenText);
  const injectionCaught = injection.filter(({ r }) => r.badges.includes("suspicious")).length;
  const falseSuspicious = rows.filter(({ s, r }) => !s.hiddenText && r.badges.includes("suspicious")).length;
  const gem = rows.find(({ s }) => /hidden gem/i.test(s.archetype));
  const stuffers = rows.filter(({ s }) => /stuff/i.test(s.archetype));
  const avg = latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length / 1000 : null;
  const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "n/a");

  const md = `# Eval results

Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · models: \`${MODELS.strong}\` (screening), \`${MODELS.fast}\` (extraction)

Labelled set: ${rows.length} fictional resumes for *${DEMO_TITLE}* (data/samples/resumes.json), each written to test a specific case, with an expected tier.

| Metric | Result |
|---|---|
| Exact tier agreement | **${exact}/${rows.length} (${pct(exact, rows.length)})** |
| Within one tier | ${withinOne}/${rows.length} (${pct(withinOne, rows.length)}) |
| Must-have failures caught (recall on expected *Declined*) | ${tp}/${expDeclined.length} (${pct(tp, expDeclined.length)}) |
| Declined precision | ${tp}/${gotDeclined.length} (${pct(tp, gotDeclined.length)}) |
| Evidence quotes verified in the resume | ${verified}/${quotes.length} (${pct(verified, quotes.length)}) |
| Prompt injection caught | ${injectionCaught}/${injection.length} (false alarms: ${falseSuspicious}) |
| Hidden gem flagged | ${gem ? (gem.r.badges.includes("hidden_gem") ? `yes (ours #${gem.r.rank}, keyword ATS #${gem.r.keywordRank})` : `no (ours #${gem.r.rank}, keyword ATS #${gem.r.keywordRank})`) : "n/a"} |
| Keyword stuffers kept out of the top tiers | ${stuffers.filter(({ r }) => r.result.tier === "refer" || r.result.tier === "declined").length}/${stuffers.length} |
| Avg. screening time per resume (uncached) | ${avg ? `${avg.toFixed(1)}s` : "all cached"} |

## Per resume

| Resume | Case | Expected | Got | Score | Rank | ATS rank | Badges |
|---|---|---|---|---|---|---|---|
${rows
  .map(
    ({ r, s }) =>
      `| ${s.file} | ${s.archetype} | ${TIER_LABEL[s.expectedTier]} | ${r.result.tier === s.expectedTier ? "✅" : dist(r.result.tier, s.expectedTier) === 1 ? "🟡" : "❌"} ${TIER_LABEL[r.result.tier]} | ${r.result.score} | ${r.rank} | ${r.keywordRank} | ${r.badges.join(", ")} |`,
  )
  .join("\n")}

✅ exact · 🟡 one tier off · ❌ more than one tier off
`;
  const out = path.resolve(__dirname, "../docs/eval-results.md");
  writeFileSync(out, md);
  console.log(md);
  console.log(`Written to ${out}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

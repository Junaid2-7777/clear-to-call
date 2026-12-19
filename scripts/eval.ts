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
import { makeVerifier } from "../lib/verify";
import { scanForInjection } from "../lib/injection";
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
  const parseMs: number[] = [];

  await pool(samples, 4, async (s) => {
    const bytes = readFileSync(path.join(FILES_DIR, s.file));
    const p0 = performance.now();
    const text = await extractResumeText(s.file, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    parseMs.push(performance.now() - p0);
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
  const exactQuotes = quotes.filter((q) => q.verified === "exact").length;
  const injection = rows.filter(({ s }) => s.hiddenText);
  const injectionCaught = injection.filter(({ r }) => r.badges.includes("suspicious")).length;
  const falseSuspicious = rows.filter(({ s, r }) => !s.hiddenText && r.badges.includes("suspicious")).length;
  const gem = rows.find(({ s }) => /hidden gem/i.test(s.archetype));
  const stuffers = rows.filter(({ s }) => /stuff/i.test(s.archetype));
  const avg = latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length / 1000 : null;
  const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "n/a");

  // Head-to-head ranking quality against a keyword-matching ATS on the same pool.
  // Graded relevance from the expected tier: Clear 3, Conditional 2, Refer 1, Declined 0.
  const GAIN: Record<string, number> = { clear: 3, conditional: 2, refer: 1, declined: 0 };
  const order = (key: "rank" | "keywordRank") => [...rows].sort((a, b) => a.r[key] - b.r[key]).map(({ s }) => s);
  const ours = order("rank");
  const ats = order("keywordRank");
  const dcg = (list: SampleResume[], k: number) =>
    list.slice(0, k).reduce((sum, s, i) => sum + (2 ** GAIN[s.expectedTier] - 1) / Math.log2(i + 2), 0);
  const ideal = [...samples].sort((a, b) => GAIN[b.expectedTier] - GAIN[a.expectedTier]);
  const ndcg = (list: SampleResume[], k: number) => dcg(list, k) / dcg(ideal, k);
  const callable = (s: SampleResume) => s.expectedTier === "clear" || s.expectedTier === "conditional";
  const precAt = (list: SampleResume[], k: number) => list.slice(0, k).filter(callable).length;
  const declinedIn = (list: SampleResume[], k: number) => list.slice(0, k).filter((s) => s.expectedTier === "declined").length;
  const stufferRanks = (list: SampleResume[]) =>
    list.map((s, i) => (/stuff/i.test(s.archetype) ? `#${i + 1}` : null)).filter(Boolean).join(", ");
  const h2h = `## Head-to-head: Clear to Call vs. a keyword-matching ATS

Same ${rows.length} resumes, same scorecard keywords. The ATS ranks by keyword hits; we rank by tier, then verified score.

| Metric | Clear to Call | Keyword ATS |
|---|---|---|
| NDCG@10 (graded by expected tier) | **${ndcg(ours, 10).toFixed(2)}** | ${ndcg(ats, 10).toFixed(2)} |
| Callable candidates in the top 5 | **${precAt(ours, 5)}/5** | ${precAt(ats, 5)}/5 |
| Callable candidates in the top 10 | **${precAt(ours, 10)}/10** | ${precAt(ats, 10)}/10 |
| Must-have failures in the top 10 | **${declinedIn(ours, 10)}** | ${declinedIn(ats, 10)} |
| Keyword stuffers' ranks | **${stufferRanks(ours)}** | ${stufferRanks(ats)} |
| Hidden gem's rank | **#${gem?.r.rank ?? "n/a"}** | #${gem?.r.keywordRank ?? "n/a"} |

"Callable" = expected Clear to Call or Conditional.
`;

  // Speed of the deterministic layer (no model calls): median of repeated runs.
  const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const time = (fn: () => void, runs = 500) =>
    median(Array.from({ length: runs }, () => { const t = performance.now(); fn(); return performance.now() - t; }));
  const rerankMs = time(() => rankPool(cands, DEMO_SCORECARD));
  const verifyMs = time(() => {
    for (const r of ranked) {
      const v = makeVerifier(r.candidate.redactedText!);
      for (const c of r.candidate.screening!.criteria) for (const e of c.evidence) v(e.quote);
      for (const k of r.candidate.screening!.knockouts) for (const e of k.evidence) v(e.quote);
    }
  }, 50);
  const scanMs = time(() => cands.forEach((c) => scanForInjection(c.text)), 200);
  const fmtMs = (ms: number) => (ms < 1 ? `${Math.round(ms * 1000)} µs` : `${ms.toFixed(1)} ms`);
  const speed = `## Speed of the deterministic layer

Everything after the model call is plain TypeScript. Median of repeated runs on a laptop, no network.

| Step | Time |
|---|---|
| Re-rank all ${cands.length} candidates after a weight change | **${fmtMs(rerankMs)}** (0 model calls) |
| Verify all ${quotes.length} evidence quotes against the resumes | **${fmtMs(verifyMs)}** |
| Scan all ${cands.length} resumes for prompt injection | **${fmtMs(scanMs)}** |
| Parse a PDF/DOCX resume to text (median) | **${fmtMs(median(parseMs))}** |
`;

  const md = `# Eval results

Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · models: \`${MODELS.strong}\` (screening), \`${MODELS.fast}\` (extraction)

Labelled set: ${rows.length} fictional resumes for *${DEMO_TITLE}* (data/samples/resumes.json), each written to test a specific case, with an expected tier.

| Metric | Result |
|---|---|
| Exact tier agreement | **${exact}/${rows.length} (${pct(exact, rows.length)})** |
| Within one tier | ${withinOne}/${rows.length} (${pct(withinOne, rows.length)}) |
| Must-have failures caught (recall on expected *Declined*) | ${tp}/${expDeclined.length} (${pct(tp, expDeclined.length)}) |
| Declined precision | ${tp}/${gotDeclined.length} (${pct(tp, gotDeclined.length)}) |
| Evidence quotes verified in the resume | ${verified}/${quotes.length} (${pct(verified, quotes.length)}; word for word: ${exactQuotes}, near match: ${verified - exactQuotes}) |
| Prompt injection caught | ${injectionCaught}/${injection.length} (false alarms: ${falseSuspicious}) |
| Hidden gem flagged | ${gem ? (gem.r.badges.includes("hidden_gem") ? `yes (ours #${gem.r.rank}, keyword ATS #${gem.r.keywordRank})` : `no (ours #${gem.r.rank}, keyword ATS #${gem.r.keywordRank})`) : "n/a"} |
| Keyword stuffers kept out of the top tiers | ${stuffers.filter(({ r }) => r.result.tier === "refer" || r.result.tier === "declined").length}/${stuffers.length} |
${avg ? `| Avg. screening time per resume (uncached) | ${avg.toFixed(1)}s |\n` : ""}
${h2h}
${speed}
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

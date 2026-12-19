/**
 * Seeds the "Try the demo role" template: screens every sample resume once through the real pipeline,
 * then pre-computes pool insights and the job posting. Visitors get an instant copy (no LLM calls).
 *
 *   npm run samples && npm run seed
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { db } from "../lib/db";
import { Candidate, Role, toCandidateDTO } from "../lib/models";
import { extractResumeText } from "../lib/parse";
import { screenText } from "../lib/pipeline/screen";
import { buildInsights, buildPosting } from "../lib/services";
import { criteriaHash, sha } from "../lib/hash";
import { rankPool, TIER_LABEL } from "../lib/scoring";
import { DEMO_JD, DEMO_KEY, DEMO_SCORECARD, DEMO_SUMMARY, DEMO_TITLE } from "../data/demo";
import { FILES_DIR, loadSamples } from "./make-samples";

async function pool<T>(items: T[], limit: number, run: (t: T) => Promise<void>) {
  const q = [...items];
  await Promise.all(Array.from({ length: limit }, async () => { while (q.length) await run(q.shift()!); }));
}

async function main() {
  await db();
  const samples = loadSamples();

  const role = await Role.create({
    title: DEMO_TITLE,
    jd: DEMO_JD,
    summary: DEMO_SUMMARY,
    scorecard: DEMO_SCORECARD,
    criteriaHash: criteriaHash(DEMO_SCORECARD),
    isDemo: false, // flipped to true only after everything succeeds
    demoKey: DEMO_KEY,
  });
  console.log(`Seeding demo role ${role._id} with ${samples.length} resumes…`);

  let failures = 0;
  await pool(samples, 4, async (s) => {
    const bytes = readFileSync(path.join(FILES_DIR, s.file));
    const t0 = Date.now();
    try {
      const text = await extractResumeText(s.file, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
      const out = await screenText({ text, roleTitle: DEMO_TITLE, scorecard: DEMO_SCORECARD });
      await Candidate.create({ roleId: role._id, fileName: s.file, status: "done", text, textHash: sha(text), ...out });
      console.log(`✓ ${s.file} (${((Date.now() - t0) / 1000).toFixed(1)}s${out.llm.cached ? ", cached" : ""})`);
    } catch (e) {
      failures++;
      console.log(`✗ ${s.file}: ${(e as Error).message}`);
    }
  });
  if (failures) {
    console.log(`\n${failures} resumes failed. Demo NOT published; fix and re-run.`);
    await Candidate.deleteMany({ roleId: role._id });
    await Role.deleteOne({ _id: role._id });
    return;
  }

  const candidates = (await Candidate.find({ roleId: role._id }).sort({ fileName: 1 }).lean()).map(toCandidateDTO);
  const ranked = rankPool(candidates, DEMO_SCORECARD);
  console.log("\nShortlist:");
  for (const r of ranked)
    console.log(`  #${String(r.rank).padStart(2)} ${String(r.result.score).padStart(3)}  ${TIER_LABEL[r.result.tier].padEnd(13)} ${r.candidate.fileName}  ${r.badges.join(" ")}`);

  console.log("\nPool insights…");
  const insights = await buildInsights(DEMO_SCORECARD, candidates);
  console.log("  " + insights.headline);

  console.log("Job posting…");
  const posting = await buildPosting(
    { title: DEMO_TITLE, jd: DEMO_JD, scorecard: DEMO_SCORECARD },
    {
      company: "Bluebonnet Home Loans",
      location: "Dallas, TX",
      workplace: "hybrid",
      salary: "",
      applyUrl: "",
      region: "us",
    },
  );
  console.log("  " + posting.title);

  // Publish: this becomes the template, older templates are retired.
  await Role.updateMany({ isDemo: true, demoKey: DEMO_KEY }, { $set: { isDemo: false, demoKey: null } });
  await Role.updateOne({ _id: role._id }, { $set: { isDemo: true, insights, posting } });
  console.log(`\nDemo published: role ${role._id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

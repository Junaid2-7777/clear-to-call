import { callJSON, MODELS, type Reasoning } from "./llm";
import { DistributionSchema, InsightsSchema, PostingSchema, ScorecardDraftSchema } from "./schemas";
import { SCORECARD_SYSTEM, scorecardUser } from "@/prompts/scorecard";
import { INSIGHTS_SYSTEM, insightsUser } from "@/prompts/insights";
import { DISTRIBUTION_SYSTEM, POSTING_SYSTEM, distributionUser, postingUser } from "@/prompts/posting";
import { rankPool, TIER_LABEL } from "./scoring";
import { criteriaHash } from "./hash";
import platforms from "@/data/platforms.json";
import type { CandidateDTO, Insights, Posting, PostingInputs, Scorecard } from "./types";

export type Platform = (typeof platforms)[number];
export const PLATFORMS: Platform[] = platforms;

/** Intake: JD → scorecard draft with stable ids (k1, c1, n1…). */
export async function draftScorecard(jd: string) {
  const { data } = await callJSON({
    model: MODELS.strong,
    system: SCORECARD_SYSTEM,
    user: scorecardUser(jd),
    schema: ScorecardDraftSchema,
    name: "scorecard",
    maxTokens: 3000,
  });
  const scorecard: Scorecard = {
    knockouts: data.knockouts.map((k, i) => ({ id: `k${i + 1}`, ...k })),
    criteria: data.criteria.map((c, i) => ({ id: `c${i + 1}`, ...c, weight: Math.round(c.weight) })),
    niceToHaves: data.niceToHaves.map((n, i) => ({ id: `n${i + 1}`, ...n })),
    keywords: [...new Set(data.keywords.map((k) => k.trim()).filter(Boolean))],
  };
  return { title: data.title, summary: data.summary, scorecard };
}

/** One call per pool, reasoning over every candidate at once: thinking pays off here (see docs/model-bakeoff.md). */
const INSIGHTS_REASONING = (process.env.INSIGHTS_REASONING || "low") as Reasoning;

/** Pool insights: anonymised table of results → patterns and suggested scorecard changes. */
export async function buildInsights(card: Scorecard, candidates: CandidateDTO[]): Promise<Insights> {
  const ranked = rankPool(candidates, card);
  const table = ranked.map((r, i) => ({
    id: `C${String(i + 1).padStart(2, "0")}`,
    tier: TIER_LABEL[r.result.tier],
    score: r.result.score,
    // Status plus the screener's working (e.g. role spans for a years requirement). Screening ran on
    // redacted text, so these notes carry no names.
    knockouts: Object.fromEntries(
      r.candidate.screening!.knockouts.map((k) => [k.id, { status: k.status, note: k.note.slice(0, 300) }]),
    ),
    criteria: Object.fromEntries(r.result.criterion.map((c) => [c.id, c.effective])),
    totalWorkYears: r.candidate.profile?.totalYearsExperience ?? null,
    summary: r.candidate.screening!.summary,
  }));
  const { data } = await callJSON({
    model: MODELS.strong,
    system: INSIGHTS_SYSTEM,
    user: insightsUser(JSON.stringify(card, null, 2), JSON.stringify(table)),
    schema: InsightsSchema,
    name: "pool_insights",
    maxTokens: 2500,
    reasoning: INSIGHTS_REASONING,
  });
  // Drop suggestions that point at ids that don't exist.
  const knockoutIds = new Set(card.knockouts.map((k) => k.id));
  const criterionIds = new Set(card.criteria.map((c) => c.id));
  const suggestions = data.suggestions.filter((s) =>
    s.kind === "add_criterion"
      ? true
      : s.kind === "reweight"
        ? s.targetId === null || criterionIds.has(s.targetId)
        : s.targetId !== null && knockoutIds.has(s.targetId),
  );
  return {
    ...data,
    suggestions,
    idMap: Object.fromEntries(table.map((row, i) => [row.id, ranked[i].candidate.fileName])),
    generatedAt: new Date().toISOString(),
    criteriaHash: criteriaHash(card),
    candidateCount: ranked.length,
  };
}

function guessRoleType(text: string): string {
  const t = text.toLowerCase();
  if (/mortgage|loan officer|nmls|underwrit|loan processor/.test(t)) return "mortgage";
  if (/engineer|developer|software|devops|data scien|machine learning|\bai\b/.test(t)) return "engineering";
  if (/marketing|content|social media|seo|brand/.test(t)) return "marketing";
  if (/sales|account executive|business development/.test(t)) return "sales";
  if (/finance|accountant|analyst/.test(t)) return "finance";
  return "general";
}

/** Job posting: posting first, then platform versions + picks from the curated catalog. */
export async function buildPosting(
  role: { title: string; jd: string; scorecard: Scorecard },
  inputs: PostingInputs,
): Promise<Posting> {
  const cardJson = JSON.stringify(
    {
      knockouts: role.scorecard.knockouts.map((k) => k.label),
      criteria: role.scorecard.criteria.map((c) => c.label),
      niceToHaves: role.scorecard.niceToHaves.map((n) => n.label),
    },
    null,
    2,
  );
  const posting = await callJSON({
    model: MODELS.strong,
    system: POSTING_SYSTEM,
    user: postingUser(role.jd, cardJson, inputs),
    schema: PostingSchema,
    name: "job_posting",
    maxTokens: 3500,
  });

  // Code filters the catalog first; the model only ranks what's left.
  const roleType = guessRoleType(`${role.title} ${role.jd}`);
  const remote = inputs.workplace === "remote";
  let catalog = PLATFORMS.filter(
    (p) =>
      (p.regions.includes(inputs.region) || (remote && p.regions.includes("global"))) &&
      (p.roleTypes.includes(roleType) || p.roleTypes.includes("general")),
  );
  if (catalog.length < 5) catalog = PLATFORMS.filter((p) => p.regions.includes(inputs.region));
  const catalogJson = JSON.stringify(
    catalog.map(({ id, name, audience, bestFor, cost, seniority }) => ({ id, name, audience, bestFor, cost, seniority })),
  );

  const dist = await callJSON({
    model: MODELS.strong,
    system: DISTRIBUTION_SYSTEM,
    user: distributionUser(JSON.stringify({ ...posting.data, roleType, workplace: inputs.workplace }), catalogJson),
    schema: DistributionSchema,
    name: "job_distribution",
    maxTokens: 4000,
  });
  const valid = new Set(catalog.map((p) => p.id));
  const platformPicks = dist.data.platformPicks.filter((p) => valid.has(p.platformId));

  return {
    inputs,
    ...posting.data,
    variants: dist.data.variants,
    platformPicks,
    generatedAt: new Date().toISOString(),
  };
}

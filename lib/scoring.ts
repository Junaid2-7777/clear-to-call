import type { CandidateDTO, Scorecard, Screening, Tier } from "./types";
import { keywordHits } from "./keywords";

/**
 * Deterministic scoring. The LLM judges evidence per criterion (0–5); everything below is plain code:
 * weights → score → tier → rank → badges. Runs on the server and in the browser, so weight sliders
 * re-rank instantly without another LLM call.
 */

/**
 * Tier policy:
 * - Declined ONLY when a must-have is clearly not met. We never auto-reject someone who meets every
 *   must-have on score alone: a thin or vague resume goes to Refer, so a human takes a look.
 * - Otherwise the weighted score decides: Clear to Call ≥ 75, Conditional ≥ 60, else Refer.
 * - A must-have that is unclear (or "met" without a verified quote) caps the tier at Refer.
 * - Content aimed at the AI screener caps the tier at Refer: a human looks first.
 * - "Clear to Call" means fully vetted, so a major red flag (long gap, job-hopping, contradictions)
 *   caps it at Conditional, with the question to ask on the call.
 */
export const TIER_THRESHOLDS = { clear: 75, conditional: 60 } as const;
/** Without at least one verified quote, a criterion can't score above this. */
export const UNVERIFIED_CAP = 2;
/** Nice-to-haves add at most this many points in total. */
export const NICE_TO_HAVE_BONUS = 5;

export const TIER_ORDER: Tier[] = ["clear", "conditional", "refer", "declined"];
export const TIER_LABEL: Record<Tier, string> = {
  clear: "Clear to Call",
  conditional: "Conditional",
  refer: "Refer",
  declined: "Declined",
};
export const TIER_BLURB: Record<Tier, string> = {
  clear: "Fully vetted. Call first.",
  conditional: "Strong, with specific things to verify on the call.",
  refer: "Borderline or unclear. Needs a human look.",
  declined: "Clearly misses a must-have. Reason and evidence shown.",
};

export type ScoreResult = {
  score: number;
  tier: Tier;
  knockoutsFailed: string[];
  knockoutsUnclear: string[];
  criterion: { id: string; raw: number; effective: number; capped: boolean; weightPct: number }[];
  verifiedRatio: number;
  evidenceCount: number;
  /** Why the tier is lower than the score alone would give, if it is. */
  capReason: string | null;
};

const RED_FLAG_LABEL: Record<string, string> = {
  employment_gap: "employment gap",
  short_tenure: "short tenures",
  vague_claims: "vague claims",
  inconsistency: "inconsistent dates or titles",
  missing_info: "missing key information",
  suspicious_content: "suspicious content",
  other: "red flag",
};

export function weightPercentages(card: Scorecard): Record<string, number> {
  const total = card.criteria.reduce((s, c) => s + Math.max(0, c.weight), 0);
  return Object.fromEntries(
    card.criteria.map((c) => [c.id, total > 0 ? Math.round((Math.max(0, c.weight) / total) * 100) : 0]),
  );
}

export function scoreScreening(s: Screening, card: Scorecard): ScoreResult {
  const pct = weightPercentages(card);
  let weighted = 0;
  let totalWeight = 0;
  let evidenceCount = 0;
  let verifiedCount = 0;

  const criterion = card.criteria.map((c) => {
    const r = s.criteria.find((x) => x.id === c.id);
    const raw = r ? Math.max(0, Math.min(5, r.score)) : 0;
    const ev = r?.evidence ?? [];
    const verified = ev.filter((e) => e.verified !== "none").length;
    evidenceCount += ev.length;
    verifiedCount += verified;
    const capped = verified === 0 && raw > UNVERIFIED_CAP;
    const effective = capped ? UNVERIFIED_CAP : raw;
    const w = Math.max(0, c.weight);
    weighted += w * effective;
    totalWeight += w * 5;
    return { id: c.id, raw, effective, capped, weightPct: pct[c.id] ?? 0 };
  });

  for (const k of s.knockouts) {
    evidenceCount += k.evidence.length;
    verifiedCount += k.evidence.filter((e) => e.verified !== "none").length;
  }

  const metNice = card.niceToHaves.filter((n) =>
    s.niceToHaves.some((x) => x.id === n.id && x.met && x.evidence.some((e) => e.verified !== "none")),
  ).length;
  const bonus = card.niceToHaves.length ? (NICE_TO_HAVE_BONUS * metNice) / card.niceToHaves.length : 0;

  const base = totalWeight > 0 ? (weighted / totalWeight) * 100 : 0;
  const score = Math.round(Math.min(100, base + bonus));

  const ids = new Set(card.knockouts.map((k) => k.id));
  const knockoutsFailed = s.knockouts.filter((k) => ids.has(k.id) && k.status === "not_met").map((k) => k.id);
  // A knockout the model didn't answer counts as unclear.
  const knockoutsUnclear = card.knockouts
    .filter((k) => {
      const r = s.knockouts.find((x) => x.id === k.id);
      return !r || r.status === "unclear" || (r.status === "met" && !r.evidence.some((e) => e.verified !== "none"));
    })
    .map((k) => k.id)
    .filter((id) => !knockoutsFailed.includes(id));

  let tier: Tier = score >= TIER_THRESHOLDS.clear ? "clear" : score >= TIER_THRESHOLDS.conditional ? "conditional" : "refer";
  let capReason: string | null = null;
  const major = s.redFlags.find((f) => f.severity === "major" && f.type !== "suspicious_content");
  if (knockoutsFailed.length) tier = "declined";
  else if (knockoutsUnclear.length) {
    if (tier !== "refer") capReason = "A must-have is unclear from the resume, so a human should check it.";
    tier = "refer";
  } else if (s.suspicious?.detected) {
    // Content aimed at the AI screener: never let it reach the top tiers without a human look.
    if (tier !== "refer") capReason = "The resume contains content aimed at an AI screener, so a human should review it first.";
    tier = "refer";
  } else if (tier === "clear" && major) {
    // "Clear to Call" means fully vetted: a major open question makes it Conditional.
    capReason = `Scores high, but has a major ${RED_FLAG_LABEL[major.type] ?? "red flag"} to resolve on the call.`;
    tier = "conditional";
  }

  return {
    score,
    tier,
    knockoutsFailed,
    knockoutsUnclear,
    criterion,
    verifiedRatio: evidenceCount ? verifiedCount / evidenceCount : 0,
    evidenceCount,
    capReason,
  };
}

export type Badge = "hidden_gem" | "buzzword_risk" | "suspicious";

export type Ranked = {
  candidate: CandidateDTO;
  result: ScoreResult;
  rank: number;
  keywordScore: number;
  keywordRank: number;
  badges: Badge[];
};

/**
 * Keyword hits against the CURRENT keyword list (the stored hits go stale when keywords are edited).
 * Cached per candidate object, so dragging a weight slider doesn't re-run the regexes.
 */
const kwCache = new WeakMap<CandidateDTO, { key: string; n: number }>();
function keywordCount(c: CandidateDTO, keywords: string[]): number {
  if (!c.text) return c.keywordHits.filter((k) => keywords.includes(k)).length;
  const key = keywords.join("\u0000");
  const hit = kwCache.get(c);
  if (hit?.key === key) return hit.n;
  const n = keywordHits(c.text, keywords).length;
  kwCache.set(c, { key, n });
  return n;
}

export function rankPool(candidates: CandidateDTO[], card: Scorecard): Ranked[] {
  const done = candidates.filter((c) => c.status === "done" && c.screening);
  const kwTotal = Math.max(1, card.keywords.length);

  const rows = done.map((c) => ({
    candidate: c,
    result: scoreScreening(c.screening!, card),
    keywordScore: keywordCount(c, card.keywords) / kwTotal,
  }));

  rows.sort(
    (a, b) =>
      TIER_ORDER.indexOf(a.result.tier) - TIER_ORDER.indexOf(b.result.tier) ||
      b.result.score - a.result.score ||
      b.result.verifiedRatio - a.result.verifiedRatio,
  );

  const byKeyword = [...rows].sort((a, b) => b.keywordScore - a.keywordScore);
  const keywordRank = new Map(byKeyword.map((r, i) => [r.candidate._id, i + 1]));

  const n = rows.length;
  const gemGap = Math.max(3, Math.round(n / 4));
  const topQuarter = Math.max(1, Math.ceil(n * 0.25));
  // Rank comparisons mean nothing in a tiny pool: only badge from 4 candidates up.
  const rankBadges = n >= 4;

  return rows.map((r, i) => {
    const rank = i + 1;
    const kr = keywordRank.get(r.candidate._id)!;
    const badges: Badge[] = [];
    if (rankBadges && kr - rank >= gemGap && (r.result.tier === "clear" || r.result.tier === "conditional")) badges.push("hidden_gem");
    if (
      rankBadges &&
      kr <= topQuarter &&
      r.keywordScore > 0 &&
      (r.result.tier === "refer" || r.result.tier === "declined" || r.result.verifiedRatio < 0.5) &&
      !r.result.knockoutsFailed.length
    )
      badges.push("buzzword_risk");
    if (r.candidate.screening?.suspicious.detected || r.candidate.injectionMatches.length) badges.push("suspicious");
    return { ...r, rank, keywordRank: kr, badges };
  });
}

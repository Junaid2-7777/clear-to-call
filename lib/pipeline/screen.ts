import { callJSON, MODELS, SCREEN_REASONING, type Reasoning } from "../llm";
import { ProfileSchema, ScreeningSchema } from "../schemas";
import { EXTRACT_SYSTEM, extractUser } from "@/prompts/extract";
import { SCREEN_PROMPT_VERSION, SCREEN_SYSTEM, screenUser, todayLabel } from "@/prompts/screen";
import { redact } from "../redact";
import { makeVerifier } from "../verify";
import { scanForInjection } from "../injection";
import { keywordHits } from "../keywords";
import { criteriaHash, sha } from "../hash";
import { ScreenCache } from "../models";
import type { Profile, Scorecard, Screening } from "../types";
import type { z } from "zod";

/**
 * The screening pipeline for one resume (text already extracted):
 *   injection scan → extract profile (LLM #1) → redact identity → score against scorecard (LLM #2)
 *   → verify every quote → keyword baseline.
 * Final score and tier are NOT computed here: lib/scoring.ts derives them from the stored results.
 */

export type Step = "parsing" | "scanning" | "extracting" | "redacting" | "scoring" | "verifying" | "saving";

export type ScreenOutput = {
  profile: Profile;
  redactedText: string;
  screening: Screening;
  keywordHits: string[];
  injectionMatches: string[];
  criteriaHash: string;
  llm: { models: string[]; latencyMs: number; cached: boolean };
};

const EXTRACT_VERSION = "extract-v2";

async function cached<T>(key: string, field: "profile" | "screening", run: () => Promise<T>): Promise<[T, boolean]> {
  try {
    const hit = await ScreenCache.findOne({ key }).lean<any>();
    if (hit?.[field]) return [hit[field] as T, true];
  } catch {
    /* cache is best-effort */
  }
  const value = await run();
  try {
    await ScreenCache.updateOne({ key }, { $set: { [field]: value } }, { upsert: true });
  } catch {
    /* ignore */
  }
  return [value, false];
}

/** Make sure every scorecard id has an answer, and drop ids the model invented. */
function alignToScorecard(raw: z.infer<typeof ScreeningSchema>, card: Scorecard) {
  const kById = new Map(raw.knockouts.map((k) => [k.id, k]));
  const cById = new Map(raw.criteria.map((c) => [c.id, c]));
  const nById = new Map(raw.niceToHaves.map((n) => [n.id, n]));
  return {
    ...raw,
    knockouts: card.knockouts.map(
      (k) => kById.get(k.id) ?? { id: k.id, status: "unclear" as const, note: "Not assessed.", evidence: [] },
    ),
    criteria: card.criteria.map(
      (c) => cById.get(c.id) ?? { id: c.id, score: 0, rationale: "Not assessed.", evidence: [] },
    ),
    niceToHaves: card.niceToHaves.map((n) => nById.get(n.id) ?? { id: n.id, met: false, evidence: [] }),
  };
}

export async function screenText(opts: {
  text: string;
  roleTitle: string;
  scorecard: Scorecard;
  existingProfile?: Profile | null;
  onStep?: (s: Step) => void;
  /** Overrides for experiments (scripts/bakeoff.ts). Defaults come from env. */
  screenModel?: string;
  screenReasoning?: Reasoning;
}): Promise<ScreenOutput> {
  const { text, roleTitle, scorecard, onStep = () => {} } = opts;
  // Date maths ("Jun 2020 - Present") depends on today, so cached results are only reused within a month.
  const today = todayLabel();
  const month = today.split(" ").slice(1).join("-");
  const screenModel = opts.screenModel ?? MODELS.strong;
  const screenReasoning = opts.screenReasoning ?? SCREEN_REASONING;
  const models = new Set<string>();
  let latencyMs = 0;
  let allCached = true;

  onStep("scanning");
  const injectionMatches = scanForInjection(text);

  // LLM #1: structured profile + contact details (used for redaction and display).
  onStep("extracting");
  let profile = opts.existingProfile ?? null;
  if (!profile) {
    const [p, hit] = await cached(`${EXTRACT_VERSION}:${month}:${MODELS.fast}:${sha(text)}`, "profile", async () => {
      const r = await callJSON({
        model: MODELS.fast,
        system: EXTRACT_SYSTEM,
        user: extractUser(text, today),
        schema: ProfileSchema,
        name: "resume_profile",
        maxTokens: 3000,
      });
      models.add(r.usage.model);
      latencyMs += r.usage.latencyMs;
      return r.data as Profile;
    });
    profile = p;
    allCached &&= hit;
  }

  onStep("redacting");
  const redactedText = redact(text, profile);

  // LLM #2: judge the anonymised resume against the scorecard.
  onStep("scoring");
  const cHash = criteriaHash(scorecard);
  const cacheKey = `${SCREEN_PROMPT_VERSION}:${month}:${screenModel}:${screenReasoning}:${cHash}:${sha(redactedText)}`;
  const [raw, hit] = await cached(cacheKey, "screening", async () => {
    const r = await callJSON({
      model: screenModel,
      reasoning: screenReasoning,
      system: SCREEN_SYSTEM,
      user: screenUser(scorecard, roleTitle, redactedText, today),
      schema: ScreeningSchema,
      name: "resume_screening",
      maxTokens: 5000,
    });
    models.add(r.usage.model);
    latencyMs += r.usage.latencyMs;
    return r.data;
  });
  allCached &&= hit;

  // Check every quote against the text the model actually saw.
  onStep("verifying");
  const verify = makeVerifier(redactedText);
  const aligned = alignToScorecard(raw, scorecard);
  const withEvidence = (quotes: string[]) => quotes.map((quote) => ({ quote, verified: verify(quote) }));

  const screening: Screening = {
    knockouts: aligned.knockouts.map((k) => ({ ...k, evidence: withEvidence(k.evidence) })),
    criteria: aligned.criteria.map((c) => ({ ...c, evidence: withEvidence(c.evidence) })),
    niceToHaves: aligned.niceToHaves.map((n) => ({ ...n, evidence: withEvidence(n.evidence) })),
    redFlags: aligned.redFlags,
    conditions: aligned.conditions,
    strengths: aligned.strengths,
    summary: aligned.summary,
    suspicious: injectionMatches.length
      ? {
          detected: true,
          detail: aligned.suspicious.detected
            ? aligned.suspicious.detail
            : "Text aimed at AI screeners was found in the resume (often hidden white text).",
        }
      : aligned.suspicious,
  };
  if (injectionMatches.length && !screening.redFlags.some((f) => f.type === "suspicious_content")) {
    screening.redFlags.unshift({
      type: "suspicious_content",
      detail: "Hidden or AI-directed instructions found in the resume text.",
      quote: injectionMatches[0],
    });
  }

  return {
    profile,
    redactedText,
    screening,
    keywordHits: keywordHits(text, scorecard.keywords),
    injectionMatches,
    criteriaHash: cHash,
    llm: { models: [...models], latencyMs, cached: allCached },
  };
}

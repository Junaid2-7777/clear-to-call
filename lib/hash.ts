import { createHash } from "node:crypto";
import type { Scorecard } from "./types";

export const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);

/**
 * Hash of what the screening model actually judges against: knockouts, criteria and nice-to-haves
 * (labels + descriptions). Weights are NOT included: changing a weight never needs a new LLM call.
 */
export function criteriaHash(card: Scorecard): string {
  return sha(
    JSON.stringify({
      k: card.knockouts.map((k) => [k.id, k.label, k.description]),
      c: card.criteria.map((c) => [c.id, c.label, c.description]),
      n: card.niceToHaves.map((n) => [n.id, n.label]),
    }),
  );
}

import type { Verification } from "./types";

/**
 * Evidence verification: is a quote the model gave us really in the resume?
 *
 * 1. Normalise both (lowercase, unify quotes/dashes, drop punctuation, collapse spaces).
 * 2. Exact substring after normalising → "exact".
 * 3. Otherwise slide a window the size of the quote across the resume and take the best
 *    token overlap. ≥ 85% → "near" (small differences like a dropped word or fixed typo).
 * 4. A quote that joins nearby lines with " | " or " ... " (e.g. "Loan Officer, Acme | Jun 2020 - Dec 2020", where
 *    the resume has a city line in between) → "near" if every fragment is in the resume and they all
 *    sit within a few lines of each other.
 * 5. Otherwise → "none" (the model paraphrased or invented it).
 */

export function normalise(s: string): string {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u2018\u2019\u201C\u201D]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^a-z0-9$%#+.\-' ]+/g, " ")
    .replace(/(?<![0-9])[.\-'](?![0-9])/g, " ") // keep "1.5", "2019-2021"; drop other punctuation
    .replace(/\s+/g, " ")
    .trim();
}

const tokens = (s: string) => (s ? s.split(" ") : []);

export function bestWindowOverlap(quoteTokens: string[], textTokens: string[]): number {
  const n = quoteTokens.length;
  if (n === 0 || textTokens.length === 0) return 0;
  const need = new Map<string, number>();
  for (const t of quoteTokens) need.set(t, (need.get(t) ?? 0) + 1);

  const win = Math.min(n, textTokens.length);
  const have = new Map<string, number>();
  let matched = 0;
  const add = (t: string) => {
    const c = (have.get(t) ?? 0) + 1;
    have.set(t, c);
    if (c <= (need.get(t) ?? 0)) matched++;
  };
  const remove = (t: string) => {
    const c = have.get(t) ?? 0;
    if (c <= (need.get(t) ?? 0)) matched--;
    have.set(t, c - 1);
  };

  for (let i = 0; i < win; i++) add(textTokens[i]);
  let best = matched;
  for (let i = win; i < textTokens.length; i++) {
    add(textTokens[i]);
    remove(textTokens[i - win]);
    if (matched > best) best = matched;
  }
  return best / n;
}

/** How far apart (in normalised characters) joined fragments may be. About 3–4 resume lines. */
const FRAGMENT_SPAN = 240;

export function verifyQuote(quote: string, text: string, normalisedText?: string): Verification {
  const q = normalise(quote);
  if (q.length < 3) return "none";
  const t = normalisedText ?? normalise(text);
  if (t.includes(q)) return "exact";

  // Joined with "|", "•", "·" or an elision ("...", "…").
  const parts = quote.split(/\s*(?:[|\u2022\u00b7\u2026]|\.{3})\s*/).map(normalise).filter(Boolean);
  if (parts.length > 1 && parts.every((p) => p.length >= 3) && fragmentsNearby(parts, t)) return "near";

  const qt = tokens(q);
  if (qt.length < 4) return "none"; // too short to fuzzy-match safely
  return bestWindowOverlap(qt, tokens(t)) >= 0.85 ? "near" : "none";
}

/** Every fragment occurs in the text, and some placement of them fits inside FRAGMENT_SPAN. */
function fragmentsNearby(parts: string[], t: string): boolean {
  const positions = parts.map((p) => {
    const out: number[] = [];
    for (let i = t.indexOf(p); i !== -1; i = t.indexOf(p, i + 1)) out.push(i);
    return out;
  });
  if (positions.some((ps) => !ps.length)) return false;
  // Anchor on each occurrence of the first fragment; the rest must fall within the span after it.
  return positions[0].some((start) =>
    positions.slice(1).every((ps) => ps.some((i) => i >= start - FRAGMENT_SPAN && i <= start + FRAGMENT_SPAN)),
  );
}

/** Verify a batch of quotes against one resume (normalises the resume once). */
export function makeVerifier(text: string) {
  const t = normalise(text);
  return (quote: string) => verifyQuote(quote, text, t);
}

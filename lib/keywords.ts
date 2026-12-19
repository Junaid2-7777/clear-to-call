/**
 * The "traditional ATS" baseline: which scorecard keywords appear in the resume text?
 * Used only to compare against our evidence-based ranking (hidden gem / buzzword risk badges).
 */
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function keywordHits(text: string, keywords: string[]): string[] {
  const hits: string[] = [];
  for (const kw of keywords) {
    const k = kw.trim();
    if (!k) continue;
    // Whole-word-ish match, allowing a plural "s".
    const re = new RegExp(`(?<![a-z0-9])${escape(k)}s?(?![a-z0-9])`, "i");
    if (re.test(text)) hits.push(k);
  }
  return hits;
}

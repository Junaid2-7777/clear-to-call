/**
 * Inclusive-language check for job postings. A fixed word list, so it's instant and predictable.
 */
const TERMS: { re: RegExp; term: string; suggestion: string }[] = [
  { re: /\brock ?stars?\b/i, term: "rockstar", suggestion: "skilled / high-performing" },
  { re: /\bninjas?\b/i, term: "ninja", suggestion: "expert" },
  { re: /\bgurus?\b/i, term: "guru", suggestion: "specialist" },
  { re: /\bwizards?\b/i, term: "wizard", suggestion: "expert" },
  { re: /\bdominant\b|\bdominate\b/i, term: "dominate", suggestion: "lead / excel" },
  { re: /\baggressive(ly)?\b/i, term: "aggressive", suggestion: "ambitious / proactive" },
  { re: /\bcompetitive spirit\b/i, term: "competitive spirit", suggestion: "motivated by results" },
  { re: /\byoung\b|\byouthful\b/i, term: "young", suggestion: "remove (age-coded)" },
  { re: /\bdigital natives?\b/i, term: "digital native", suggestion: "comfortable with digital tools" },
  { re: /\brecent (?:college )?grad(?:uate)?s?\b/i, term: "recent graduate", suggestion: "early-career (if needed)" },
  { re: /\bnative (?:english )?speakers?\b/i, term: "native speaker", suggestion: "fluent in English" },
  { re: /\bsalesman\b|\bsalesmen\b/i, term: "salesman", suggestion: "salesperson" },
  { re: /\bchairman\b/i, term: "chairman", suggestion: "chair" },
  { re: /\bmanpower\b/i, term: "manpower", suggestion: "staff / workforce" },
  { re: /\bhe\/him\b|\bhe will\b|\bhis (?:team|role|clients)\b/i, term: "he / his", suggestion: "you / they" },
  { re: /\bwork hard,? play hard\b/i, term: "work hard, play hard", suggestion: "describe the actual culture" },
  { re: /\bfamily\b(?= (?:atmosphere|environment|culture))/i, term: "we're a family", suggestion: "supportive team" },
  { re: /\bhigh energy\b/i, term: "high energy", suggestion: "enthusiastic" },
];

export type InclusiveFinding = { term: string; suggestion: string; context: string };

export function inclusiveCheck(text: string): InclusiveFinding[] {
  const out: InclusiveFinding[] = [];
  for (const t of TERMS) {
    const m = text.match(t.re);
    if (m && m.index !== undefined) {
      out.push({
        term: t.term,
        suggestion: t.suggestion,
        context: text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, " ").trim(),
      });
    }
  }
  return out;
}

const SALARY_RE = /(\$|₹|usd|inr|lpa|ctc|per (?:year|annum|hour)|\/hr|\/yr|salary|compensation)\s*[:\-]?\s*\d|\d[\d,.]*\s*(k|lpa|lakh)\b/i;
export const hasSalary = (text: string) => SALARY_RE.test(text);

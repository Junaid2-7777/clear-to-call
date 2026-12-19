import type { PostingInputs } from "@/lib/types";

// Prompts for the job posting feature: (1) a ready-to-publish posting, (2) per-platform versions and
// where to post. Platform picks are chosen ONLY from our curated catalog (data/platforms.json),
// so the model cannot invent job boards.

export const POSTING_SYSTEM = `You are an expert recruitment marketer. Write a ready-to-publish job posting.
- title: the searchable title candidates actually type (no "rockstar/ninja"), plus a short qualifier if useful
  (e.g. "Mortgage Loan Officer (NMLS) - Dallas, TX").
- hook: 1-2 sentences that make the right person want to read on. Specific, not hype.
- about: 2-4 sentences about the role and why it matters.
- responsibilities: 4-7 bullets, outcome-focused.
- mustHaves: the real requirements only. niceToHaves: bonuses.
- compensation: use the salary given; if none is given, return null (do not invent numbers).
- benefits: only ones stated or clearly implied; [] if unknown.
- howToApply: short and clear; use the apply link if given.
- eeo: a short equal-opportunity statement.
- missingInfo: important details the employer should add before publishing (pay range, location, schedule…).
Use inclusive, plain language. No gendered words, no age-coded words ("young", "digital native"),
no "rockstar/ninja/guru". Never invent facts about the company.`;

export function postingUser(jd: string, scorecardJson: string, inputs: PostingInputs) {
  return `Employer details (may be blank):\n${JSON.stringify(inputs, null, 2)}\n\nScreening scorecard:\n${scorecardJson}\n\nOriginal job description:\n<jd>\n${jd.slice(0, 12000)}\n</jd>`;
}

export const DISTRIBUTION_SYSTEM = `You are a social media and recruitment marketing specialist.
Given a finished job posting and a catalog of job platforms, write platform-specific versions and pick
where to post.

variants:
- linkedin: a LinkedIn feed post (not the job listing): a strong first line, 3-5 short lines or bullets,
  a call to action, 3-5 relevant hashtags. Max 1200 characters.
- indeed: a structured, keyword-rich listing in plain text with clear section headings. Max 2500 characters.
- x: a single post, max 270 characters, with 1-2 hashtags.
- instagram: a caption with a scroll-stopping first line, short lines, emoji used sparingly, 5-10 hashtags.
- whatsapp: a short message for community / referral groups, friendly, with how to apply. Max 600 characters.

platformPicks: choose 4-6 platforms ONLY from the catalog, using the exact catalog ids. Rank by fit for this
role, seniority, location and industry. "why" explains the fit in one sentence; "tip" is one practical posting
tip for that platform. Never mention platforms that are not in the catalog.`;

export function distributionUser(postingJson: string, catalogJson: string) {
  return `Job posting:\n${postingJson}\n\nPlatform catalog:\n${catalogJson}`;
}

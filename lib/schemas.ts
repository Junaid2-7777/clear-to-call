import { z } from "zod";

// Schemas for what the LLM returns. Each one is validated before anything is saved.
// Nullable instead of optional so the schemas work with strict JSON-schema output.

export const ScorecardDraftSchema = z.object({
  title: z.string().describe("Clean job title, e.g. 'Mortgage Loan Officer'"),
  summary: z.string().describe("One sentence: what this hire must do well"),
  knockouts: z
    .array(
      z.object({
        label: z.string().describe("Short must-have, e.g. 'Active NMLS license'"),
        description: z.string().describe("What counts as evidence in a resume"),
      }),
    )
    .max(4),
  criteria: z
    .array(
      z.object({
        label: z.string(),
        description: z.string().describe("What strong evidence looks like"),
        weight: z.number().min(1).max(10).describe("Relative importance 1-10"),
      }),
    )
    .min(3)
    .max(6),
  niceToHaves: z.array(z.object({ label: z.string() })).max(5),
  keywords: z.array(z.string()).max(25).describe("Terms a keyword-based ATS would search for"),
});

export const ProfileSchema = z.object({
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  streetAddress: z.string().nullable().describe("Full street address line if present, else null"),
  links: z.array(z.string()).describe("URLs / handles exactly as written (LinkedIn, GitHub, site)"),
  headline: z.string().nullable(),
  currentTitle: z.string().nullable(),
  totalYearsExperience: z.number().nullable(),
  roles: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      start: z.string().nullable(),
      end: z.string().nullable(),
    }),
  ),
  skills: z.array(z.string()),
  licences: z.array(z.string()).describe("Licences and certifications, with IDs if shown"),
  education: z.array(z.object({ degree: z.string(), school: z.string(), year: z.string().nullable() })),
});

const Quotes = z.array(z.string()).max(3).describe("Verbatim quotes copied exactly from the resume");

export const ScreeningSchema = z.object({
  knockouts: z.array(
    // Evidence and working come BEFORE the verdict, so the verdict follows from the reasoning.
    z.object({
      id: z.string(),
      evidence: Quotes,
      note: z.string(),
      status: z.enum(["met", "not_met", "unclear"]),
    }),
  ),
  criteria: z.array(
    z.object({
      id: z.string(),
      evidence: Quotes,
      rationale: z.string(),
      score: z.number().int().min(0).max(5),
    }),
  ),
  niceToHaves: z.array(z.object({ id: z.string(), met: z.boolean(), evidence: Quotes })),
  redFlags: z
    .array(
      z.object({
        type: z.enum([
          "employment_gap",
          "short_tenure",
          "vague_claims",
          "inconsistency",
          "missing_info",
          "suspicious_content",
          "other",
        ]),
        detail: z.string(),
        quote: z.string().nullable(),
        severity: z.enum(["minor", "major"]),
      }),
    )
    .max(5),
  conditions: z
    .array(z.object({ question: z.string(), why: z.string() }))
    .min(2)
    .max(5),
  strengths: z.array(z.string()).max(3),
  summary: z.string(),
  suspicious: z.object({ detected: z.boolean(), detail: z.string() }),
});

export const InsightsSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  gaps: z.array(z.string()).max(4),
  suggestions: z
    .array(
      z.object({
        kind: z.enum(["relax_knockout", "remove_knockout", "reweight", "add_criterion"]),
        targetId: z.string().nullable(),
        proposedLabel: z.string().nullable(),
        proposedDescription: z.string().nullable(),
        proposedWeights: z.array(z.object({ id: z.string(), weight: z.number().min(0).max(10) })),
        rationale: z.string(),
      }),
    )
    .max(3),
});

export const PostingSchema = z.object({
  title: z.string(),
  hook: z.string(),
  about: z.string(),
  responsibilities: z.array(z.string()).min(3).max(8),
  mustHaves: z.array(z.string()).max(8),
  niceToHaves: z.array(z.string()).max(6),
  compensation: z.string().nullable(),
  benefits: z.array(z.string()).max(8),
  howToApply: z.string(),
  eeo: z.string(),
  missingInfo: z.array(z.string()).max(6),
});

export const DistributionSchema = z.object({
  variants: z.object({
    linkedin: z.string(),
    indeed: z.string(),
    x: z.string(),
    instagram: z.string(),
    whatsapp: z.string(),
  }),
  platformPicks: z
    .array(z.object({ platformId: z.string(), why: z.string(), tip: z.string() }))
    .min(3)
    .max(6),
});

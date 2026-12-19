// Shared types used by the server pipeline and the client UI.

export type Knockout = { id: string; label: string; description: string };
export type Criterion = {
  id: string;
  label: string;
  description: string;
  /** Relative importance 0–10. Shown to the recruiter as a percentage of the total. */
  weight: number;
};
export type NiceToHave = { id: string; label: string };

export type Scorecard = {
  knockouts: Knockout[];
  criteria: Criterion[];
  niceToHaves: NiceToHave[];
  keywords: string[];
};

export type Verification = "exact" | "near" | "none";
export type Evidence = { quote: string; verified: Verification };

export type KnockoutStatus = "met" | "not_met" | "unclear";

export type RedFlagType =
  | "employment_gap"
  | "short_tenure"
  | "vague_claims"
  | "inconsistency"
  | "missing_info"
  | "suspicious_content"
  | "other";

export type Profile = {
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  streetAddress: string | null;
  links: string[];
  headline: string | null;
  currentTitle: string | null;
  totalYearsExperience: number | null;
  roles: { title: string; company: string; start: string | null; end: string | null }[];
  skills: string[];
  licences: string[];
  education: { degree: string; school: string; year: string | null }[];
};

export type Screening = {
  knockouts: { id: string; status: KnockoutStatus; note: string; evidence: Evidence[] }[];
  criteria: { id: string; score: number; rationale: string; evidence: Evidence[] }[];
  niceToHaves: { id: string; met: boolean; evidence: Evidence[] }[];
  /** severity is missing on results screened before it existed: treated as minor. */
  redFlags: { type: RedFlagType; detail: string; quote: string | null; severity?: "minor" | "major" }[];
  conditions: { question: string; why: string }[];
  strengths: string[];
  summary: string;
  suspicious: { detected: boolean; detail: string };
};

export type CandidateStatus = "processing" | "done" | "error";

export type CandidateDTO = {
  _id: string;
  roleId: string;
  fileName: string;
  status: CandidateStatus;
  error?: string | null;
  text: string;
  redactedText: string;
  criteriaHash: string;
  profile: Profile | null;
  screening: Screening | null;
  keywordHits: string[];
  injectionMatches: string[];
  llm: { models: string[]; latencyMs: number; cached: boolean } | null;
  createdAt: string;
};

export type InsightSuggestion = {
  kind: "relax_knockout" | "remove_knockout" | "reweight" | "add_criterion";
  targetId: string | null;
  proposedLabel: string | null;
  proposedDescription: string | null;
  proposedWeights: { id: string; weight: number }[];
  rationale: string;
};

export type Insights = {
  headline: string;
  summary: string;
  gaps: string[];
  suggestions: InsightSuggestion[];
  generatedAt: string;
  criteriaHash: string;
  candidateCount: number;
  /** Anonymous id used in the text (C01…) → candidate fileName (stable across demo copies), so the UI can show names. */
  idMap?: Record<string, string>;
};

export type PlatformPick = { platformId: string; why: string; tip: string };

export type Posting = {
  inputs: PostingInputs;
  title: string;
  hook: string;
  about: string;
  responsibilities: string[];
  mustHaves: string[];
  niceToHaves: string[];
  compensation: string | null;
  benefits: string[];
  howToApply: string;
  eeo: string;
  missingInfo: string[];
  variants: { linkedin: string; indeed: string; x: string; instagram: string; whatsapp: string };
  platformPicks: PlatformPick[];
  generatedAt: string;
};

export type PostingInputs = {
  company: string;
  location: string;
  workplace: "onsite" | "hybrid" | "remote" | "";
  salary: string;
  applyUrl: string;
  region: "us" | "india" | "global";
};

export type RoleDTO = {
  _id: string;
  title: string;
  jd: string;
  summary: string;
  scorecard: Scorecard;
  criteriaHash: string;
  isDemo: boolean;
  insights: Insights | null;
  posting: Posting | null;
  createdAt: string;
};

export type Tier = "clear" | "conditional" | "refer" | "declined";

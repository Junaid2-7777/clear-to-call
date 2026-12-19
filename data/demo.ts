import type { Scorecard } from "@/lib/types";
import { PRESETS } from "./presets";

// The demo role uses a fixed, reviewed scorecard (instead of a fresh LLM draft) so the demo
// and the eval are repeatable. It's what the intake step produces for this JD, tidied by hand.

export const DEMO_KEY = "loan-officer";
export const DEMO_TITLE = "Mortgage Loan Officer (Purchase-focused)";
export const DEMO_SUMMARY =
  "A licensed loan officer who can grow a purchase business through realtor referrals and guide buyers to closing.";
export const DEMO_JD = PRESETS.find((p) => p.key === DEMO_KEY)!.jd;

export const DEMO_SCORECARD: Scorecard = {
  knockouts: [
    {
      id: "k1",
      label: "Active NMLS license",
      description: "An individual NMLS ID or active NMLS licence is stated on the resume.",
    },
    {
      id: "k2",
      label: "5+ years originating residential mortgages",
      description:
        "At least 5 years in loan officer / mortgage originator roles. Processor, assistant, banker or real estate agent roles don't count.",
    },
  ],
  criteria: [
    {
      id: "c1",
      label: "Production track record",
      description: "Annual closed units and/or dollar volume, rankings, sustained over several years. Numbers beat adjectives.",
      weight: 9,
    },
    {
      id: "c2",
      label: "Referral relationships",
      description: "Built a referral pipeline from realtors, builders and past clients; share of business from referrals.",
      weight: 7,
    },
    {
      id: "c3",
      label: "Purchase & product expertise",
      description: "Purchase-focused lending across Conventional, FHA, VA, USDA and down-payment assistance programs.",
      weight: 6,
    },
    {
      id: "c4",
      label: "Borrower communication",
      description: "Educating borrowers in plain language, first-time buyer guidance, reviews, workshops, client satisfaction.",
      weight: 5,
    },
    {
      id: "c5",
      label: "Tools & compliance",
      description: "Pipeline management in an LOS (Encompass) and CRM; clean compliance record (TRID, RESPA, fair lending).",
      weight: 3,
    },
  ],
  niceToHaves: [
    { id: "n1", label: "Bilingual English/Spanish" },
    { id: "n2", label: "First-time buyer / down payment assistance programs" },
    { id: "n3", label: "Existing Dallas–Fort Worth realtor relationships" },
  ],
  keywords: [
    "NMLS",
    "loan officer",
    "mortgage",
    "origination",
    "purchase",
    "refinance",
    "FHA",
    "VA",
    "USDA",
    "conventional",
    "Encompass",
    "Salesforce",
    "CRM",
    "pipeline",
    "realtor",
    "referral",
    "TRID",
    "RESPA",
    "down payment assistance",
    "first-time homebuyer",
    "underwriting",
    "pre-approval",
    "closing",
    "Spanish",
  ],
};

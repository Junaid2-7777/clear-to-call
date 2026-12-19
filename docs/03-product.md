# 03 · Product: what Clear to Call is and how it works

**Clear to Call** is an AI recruiting agent that tells a hiring team who to call first, why, and what to ask, with every reason backed by verified quotes from the resume.

Tagline: **"Know who to call first, and why."**

Video opener: *"In your clients' world, the best two words are 'clear to close.' I built Clear to Call."*

## The recruiter's real workflow, and where we fit

```
 1. INTAKE            2. SOURCE             3. SCREEN             4. SHORTLIST          5. ACT
 What does the        Post the job,         Read every resume     Decide who to         Phone screen,
 hiring manager       collect resumes       against the role      call, in order        outreach, hand-off
 actually need?
      │                    │                     │                     │                     │
 Role intake:         Job posting +         Blind, evidence-      Tiers, verified      Screening questions
 JD → editable        platform picks        based screening,      reasons, sliders,    ("conditions"),
 scorecard            (same Role)           live progress         badges, insights     outreach drafts
```

**One `Role` object drives everything.** The scorecard built at intake is used to write the posting and to screen the resumes. The two features in the brief become one connected workflow, not two bolted-on tools.

## Screens

### 1. Home
- **"Try the demo role"**: opens *Mortgage Loan Officer (NMLS required)* with 20 resumes already screened. Zero waiting for judges.
- **"Start a new role"**: paste a JD (or pick a preset: Loan Officer, Loan Processor, AI-First Software Engineer).

### 2. Role → Scorecard tab (intake)
The agent drafts a scorecard from the JD. The recruiter edits it before any resume is read.

- **Knockouts (must-haves):** pass/fail gates. e.g. *Active NMLS license*, *2+ years originating residential mortgages*. Each has a short description of what counts as evidence.
- **Weighted criteria (4–6):** e.g. *Origination volume / production* (30%), *Referral-partner relationships* (20%), *LOS / CRM tools (Encompass, Salesforce)* (15%), *Communication & client education* (20%), *Bilingual (Spanish)* (15%). Weights are sliders that always total 100%.
- **Nice-to-haves:** small bonus, never a filter.
- **Keywords:** used only for the "keyword ATS" baseline.

### 3. Role → Candidates tab (screen + shortlist)
- **Drop zone:** drag in PDF / DOCX resumes (max 30). Each row appears and fills live: *Reading → Redacting → Scoring → Verifying → Done*.
- **Tiered shortlist:** Clear to Call / Conditional / Refer / Declined, ranked within each tier.
- **Each row shows:** rank, score, tier, one-line "why call" summary, badges (🔎 Hidden gem, ⚠ Buzzword risk, 🛡 Suspicious content), verified-evidence ratio.
- **Weight sliders** in a side panel: drag and the ranking reshuffles instantly.
- **Blind mode toggle:** shows "Candidate 07" instead of names in the list (on by default during screening).
- **Pool insights banner:** "3 of 24 are Clear to Call. Nobody meets 7+ yrs; 5 meet 5+. [Relax to 5+ yrs]".

### 4. Candidate drawer (the "why")
- **Verdict:** tier, score, one-line summary.
- **Knockouts:** ✓ met / ✗ not met / ? unclear, each with its evidence.
- **Per-criterion breakdown:** score 0–5, short rationale, evidence quotes with ✓ verified / ⚠ unverified. Clicking a quote highlights it in the resume text pane.
- **Red flags:** gaps, short stints, vague claims, inconsistent dates, suspicious hidden text.
- **Conditions (screening questions):** 3–5 tailored questions, each tied to a red flag or a weak criterion. e.g. *"Your 2023 volume isn't listed. What did you close that year, in units and dollars?"*
- **Keyword ATS rank vs. our rank**, with the reason for the difference.
- **Actions (P1):** draft an interview invite / polite decline referencing specifics; copy to clipboard or open in mail app.

### 5. Role → Job Posting tab
- **Ready-to-publish posting:** searchable title, hook, about the role, responsibilities, must-haves, nice-to-haves, compensation, benefits, how to apply, EEO statement.
- **Checks:** inclusive-language warnings with suggested rewrites; pay-transparency nudge if no salary range; missing-info warnings (location, remote policy).
- **Platform versions:** LinkedIn post (hook + hashtags), Indeed listing (structured, keyword-rich), X post, Instagram caption, WhatsApp / community message. Each with a copy button.
- **Where to post:** 4–6 platforms chosen from a curated catalog, each with a reason, audience, cost and a link. e.g. *Indeed (volume for licensed LOs in the US), LinkedIn (referral networks, senior LOs), the MBA Career Center (industry niche), local Facebook real estate groups (referral partners), Instagram (brand awareness for the brokerage).*

### 6. Role → Insights tab (P1, can merge into Candidates)
- Pool summary, skill-gap chart, suggested rubric changes, "export shortlist" (CSV / copy for hiring manager).

## Scoring rules (plain TypeScript, not the LLM)

- Model returns **per-criterion scores 0–5** plus evidence. It never returns the final score.
- **Evidence policy:** if none of a criterion's evidence is verified, that criterion's score is capped at 2.
- **Final score** = Σ(weightᵢ × scoreᵢ) / Σ(weightᵢ × 5) × 100, plus up to +5 for nice-to-haves (capped at 100).
- **Tiers** (thresholds in one config file):
  - Any knockout **not met** → **Declined** (always shown with the reason; never hidden).
  - Any knockout **unclear** → at best **Refer**.
  - Score ≥ 75 → **Clear to Call**; 60–74 → **Conditional**; below 60 → **Refer**.
  - **Declined only for a clearly missed must-have.** Someone who meets every must-have is never auto-rejected on score alone; a thin or vague resume goes to Refer for a human look. (Changed after the model bake-off: vague but qualified resumes were being declined.)
- **Badges:**
  - *Hidden gem:* our rank is ≥ 5 places better than keyword rank and tier ≥ Conditional.
  - *Buzzword risk:* keyword rank in the top 25% but our tier ≤ Refer, or < 50% of evidence verified.
  - *Suspicious content:* injection patterns found in the text, or flagged by the model.

## Demo dataset

20 synthetic resumes (clearly labelled fictional) for **Mortgage Loan Officer (NMLS required)**, each with an expected tier, built to show every feature:

| # | Archetype | Shows |
|---|---|---|
| 3 | Strong, licensed, high-producing LOs | Clear to Call |
| 4 | Good but with gaps (no volume numbers, short tenure) | Conditional + screening questions |
| 3 | Borderline (adjacent roles: bank teller, real estate agent) | Refer |
| 1 | Career-switcher with strong transferable evidence | **Hidden gem** |
| 2 | Keyword stuffers (lists every term, no evidence) | **Buzzword risk** |
| 3 | Missing NMLS license | Knockout → Declined |
| 1 | Hidden white-text prompt injection | **Suspicious content** |
| 1 | Job-hopper (5 jobs in 4 years) | Red flag + question |
| 1 | Overqualified (branch manager) | Rationale handles nuance |
| 1 | DOCX format, unusual layout | Parser robustness |

Second preset: SuperKreatives' **AI-First Software Engineer** JD with ~8 resumes (stretch).

## Roadmap (README only, not built)

Inbox / ATS integrations, a workspace per broker client (white-label for SuperKreatives' clients), scheduling links in outreach, bulk ZIP upload, OCR for scanned PDFs, background queue for 1,000+ resumes, feedback loop where recruiter decisions tune the rubric.

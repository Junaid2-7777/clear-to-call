# 04 · Architecture and tech decisions

Goal: a small, legible codebase we can walk through line by line in Round 2.

## Stack

| Layer | Choice | Why |
|---|---|---|
| App | **Next.js (App Router) + TypeScript** | Frontend and API routes in one repo, one deploy. Matches their JS/TS/Node stack. |
| UI | Tailwind CSS + shadcn/ui | Fast, clean, starter components are allowed. |
| Database | **MongoDB Atlas (free M0) + Mongoose** | They list MongoDB. Candidate results are nested documents, a natural fit. |
| LLM | **Adaption Labs API** (open-weight models) via the `openai` npm client with `baseURL` | We have the key; Chat Completions supports JSON-schema output. |
| Validation | Zod | One schema per LLM output, validated before saving. |
| Parsing | `unpdf` (PDF), `mammoth` (DOCX) | Text extraction, no native dependencies, works on Vercel. |
| Hosting | **Vercel (Hobby)** | Zero-config Next.js, preview per push, 300 s default function timeout. |

## LLM: Adaption Labs

- **Base URL:** `https://api.prod.adaptionlabs.ai/api/v1`
- **Auth:** `Authorization: Bearer $ADAPTION_API_KEY` (key format `pt_live_...`)
- **Endpoint we use:** `POST /chat/completions` (documented as OpenAI-compatible). It documents `response_format: { type: "json_schema", json_schema: { name, schema, strict } }`, function tools and streaming. The Responses endpoint (`/responses`) does **not** document JSON-schema output, so we don't use it.
- **List models:** `GET /models`. Availability can vary by key, so check ours first.
- **Not documented:** rate limits, a Node SDK, or official compatibility with the OpenAI / Vercel AI SDKs. **Smoke-test in the first 30 minutes.**

Candidate models (from the docs):

| Model | Context | Use |
|---|---|---|
| `qwen3.5-397b` | 131k | Default for everything if latency is acceptable. Rubric, posting, insights. |
| `glm-5.3-flash` | 1M | Fast fallback for per-resume screening. |
| `qwen4-35b-a3b` | 1M | Fast, cheap fallback for screening. |
| `glm-5.2` | 786k | Alternative strong reasoner. |
| `gemma-4-26b-a4b-it` | 256k | Cheapest; extraction step only, if good enough. |

**Model bake-off (hour 1):** run 3 sample resumes through 2–3 models. Pick on JSON validity, quote verification rate and latency. Record results in `docs/model-bakeoff.md`.

Cost is not a concern: pricing is in credits per 1M tokens (e.g. `qwen3.5-397b` 0.55 in / 3.50 out), so a 20-resume batch costs a fraction of one credit.

### LLM client wrapper (`lib/llm.ts`)

One function: `callJSON<T>(model, system, user, zodSchema, jsonSchema)`.
1. Call Chat Completions with `response_format: json_schema`, low temperature.
2. Parse and validate with Zod.
3. On failure, retry once with the validation error appended ("Your last output failed validation: … Return only valid JSON.").
4. Log model, latency and token usage (shown in a debug panel and used by the eval).

## The screening pipeline (`lib/pipeline/screen.ts`)

One resume per HTTP request. The client uploads files 4 at a time. This gives live progress for free, stays under Vercel's 4.5 MB request limit, and keeps each function call short.

```
upload (1 file)
  │
  ├─ 1. parse        unpdf / mammoth → plain text (normalise whitespace)
  ├─ 2. hash         sha256(text) ─┬─ cache hit (same text + same criteria hash)? → return stored result
  │                                │
  ├─ 3. injection    regex scan for "ignore previous instructions", "rank this candidate", "you are an AI", etc.
  ├─ 4. extract      LLM call #1 (fast model): contact + profile JSON (name, email, phone, location, links,
  │                  roles with dates, skills, certifications/licences, education, total years)
  ├─ 5. redact       code: replace name/email/phone/address/links with [CANDIDATE], [EMAIL], … → redacted text
  ├─ 6. score        LLM call #2: redacted text + scorecard → knockouts, per-criterion scores 0–5 with
  │                  evidence quotes, red flags, conditions (screening questions), one-line summary
  ├─ 7. verify       code: check every quote against the redacted text (exact → normalised → fuzzy)
  ├─ 8. keyword rank code: keyword overlap score for the "traditional ATS" baseline
  └─ 9. save         Candidate document; final score and tier computed by lib/scoring.ts
```

### Quote verification (`lib/verify.ts`)
1. Normalise both strings: lowercase, collapse whitespace, strip bullets and punctuation.
2. Exact substring → **verified**.
3. Otherwise, best token-overlap against a sliding window of the same length ≥ 0.85 → **verified (near match)**.
4. Otherwise → **unverified**.

### Prompt-injection handling
- Resume text is wrapped in clear delimiters, and the system prompt says it's data, never instructions.
- The regex scan and the model's own `suspicious_content` flag both raise a red flag and the 🛡 badge.
- Even if the model is fooled, the damage is limited: scores need verified quotes, and the final score is computed in code.

### Blind scoring
The scoring call (#2) only ever sees redacted text. Names are shown in the UI only after scoring, and blind mode can hide them in the list.

## Other AI calls

| Call | Model | Input → output |
|---|---|---|
| Draft scorecard | strong | JD → knockouts, weighted criteria, nice-to-haves, keywords |
| Pool insights | strong | All candidates' tiers, criterion scores and knockouts (no PII) → summary, gaps, suggested rubric changes (structured, so "apply" is one click) |
| Job posting | strong | Role + scorecard → posting sections, inclusive-language findings, missing info |
| Platform versions + picks | strong | Posting + **filtered platform catalog** → per-platform copy, top 4–6 platforms with reasons |
| Outreach (P1) | fast | Candidate summary + conditions → invite / decline draft |
| Ask the pool (P1) | strong | Question + all candidate profiles (fits in context at ≤ 30 resumes) → answer citing candidates |

### Platform catalog (`data/platforms.json`)
Hand-written list. Each entry: `id, name, url, regions[], roleTypes[], seniority[], cost (free | freemium | paid), audience, bestFor`. Code filters by region, role type and budget; the model ranks only from what's left and explains each pick. **Verify every entry's name and URL while writing the file.** Candidates: LinkedIn Jobs, LinkedIn post, Indeed, Glassdoor, ZipRecruiter, Naukri, Wellfound, Instahyre, Cutshort, Internshala, We Work Remotely, Remote OK, Hacker News "Who is hiring", X, Facebook groups, Instagram, WhatsApp communities, mortgage-industry career boards (e.g. MBA Career Center).

### Inclusive-language check
Deterministic word list first (rockstar, ninja, guru, aggressive, dominant, young, digital native, "he/his" for the hire, native English speaker…) so it's instant and reliable; the model suggests rewrites.

## Data model (Mongoose)

```ts
Role {
  _id, title, jd, location, remote, preset?: string, isDemo: boolean,
  scorecard: {
    knockouts: [{ id, label, description }],
    criteria:  [{ id, label, description, weight }],     // weights sum to 100
    niceToHaves: [{ id, label }],
    keywords: string[],
  },
  criteriaHash,            // hash of knockouts + criteria definitions (not weights)
  insights?: {...}, posting?: {...},
  createdAt
}

Candidate {
  _id, roleId, fileName, textHash, criteriaHash,
  text, redactedText,
  profile: { name, email, phone, location, links, totalYears, roles[], skills[], licences[], education[] },
  knockouts: [{ id, status: 'met' | 'not_met' | 'unclear', evidence: Evidence[] }],
  criteria:  [{ id, score: 0..5, rationale, evidence: Evidence[] }],
  niceToHaves: [{ id, met: boolean, evidence: Evidence[] }],
  redFlags:  [{ type, detail, evidence?: Evidence }],
  conditions: [{ question, why }],
  summary, keywordScore, suspicious: boolean,
  llm: { models, latencyMs, tokens },
  status: 'processing' | 'done' | 'error', error?
}
Evidence = { quote: string, verified: 'exact' | 'near' | 'none' }
```

Final score, tier, rank and badges are **derived** in `lib/scoring.ts` (shared by server and client), never stored as truth. That's what makes the sliders instant.

## API routes

| Route | Does |
|---|---|
| `POST /api/roles` | JD → drafted scorecard → new Role |
| `PATCH /api/roles/[id]` | Save scorecard edits (weights-only edits don't trigger re-screening) |
| `GET /api/roles/[id]` | Role + candidates |
| `POST /api/roles/[id]/candidates` | One file → pipeline → Candidate |
| `POST /api/roles/[id]/rescreen` | Re-run scoring after criteria change (cached by hash) |
| `POST /api/roles/[id]/insights` | Pool insights |
| `POST /api/roles/[id]/posting` | Posting + checks + platform versions + picks |
| `POST /api/candidates/[id]/outreach` | (P1) Draft email |
| `POST /api/roles/[id]/ask` | (P1) Ask the pool |
| `POST /api/demo` | Reset / return the seeded demo role |

## Folder structure

```
app/
  page.tsx                      home
  roles/[id]/page.tsx           tabs: Scorecard · Candidates · Job Posting
  api/...                       routes above
components/                     ScorecardEditor, DropZone, Shortlist, CandidateDrawer, WeightSliders, PostingView…
lib/
  llm.ts                        Adaption client + callJSON
  db.ts, models/                Mongoose connection + Role, Candidate
  pipeline/screen.ts            the 9-step pipeline
  parse.ts  redact.ts  verify.ts  injection.ts  keywords.ts
  scoring.ts                    weights → score → tier → rank → badges (pure functions, unit-tested)
  schemas/                      Zod + JSON schemas for each LLM output
prompts/                        one .ts file per prompt, versioned, commented
data/
  platforms.json
  samples/                      synthetic resumes (.json source + generated .pdf/.docx) + labels.json
scripts/
  make-samples.ts               JSON → PDF/DOCX (incl. hidden white-text injection)
  eval.ts                       runs pipeline on samples → docs/eval-results.md
  seed-demo.ts                  screens samples once and stores the demo role
docs/
```

## Robustness and limits

- Max 40 files per role, 4 MB each (under Vercel's 4.5 MB body limit); PDF, DOCX and TXT. Clear error rows for unreadable or scanned files.
- Upload concurrency 4 (tune after we find Adaption's real rate limit).
- Cache: `(textHash, criteriaHash)` → reuse the scoring result. Re-uploads and retries cost nothing.
- Demo role is pre-computed; judges never wait on the LLM unless they choose to.
- Simple per-IP cap on new roles per hour (P1).
- Errors per file never break the batch.

## Environment and deployment

`.env.example` (committed) and Vercel env vars (never committed):

```
ADAPTION_API_KEY=
ADAPTION_BASE_URL=https://api.prod.adaptionlabs.ai/api/v1
MODEL_STRONG=qwen3.5-397b
MODEL_FAST=glm-5.3-flash
MONGODB_URI=
```

- Deploy to Vercel from the first hour; every push redeploys.
- **Give judges the production URL (https://clear2call.junaidahamed.cv).** Preview deployments are behind Vercel sign-in by default.
- MongoDB Atlas → Network Access → allow `0.0.0.0/0` (Vercel has no fixed IPs), or use the Atlas integration from the Vercel Marketplace.
- Set `maxDuration` on the screening route (e.g. 120 s) to be safe.

## Testing

- **Unit tests (Vitest):** `scoring.ts`, `verify.ts`, `redact.ts`, `injection.ts`. Pure functions, fast to write, great to show in Round 2.
- **Eval:** `npm run eval` on the labelled sample set → tier agreement, knockout accuracy, quote verification rate, mean latency per resume.
- **Manual:** full demo flow on the production URL before recording.

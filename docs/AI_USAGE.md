# How AI was used

A running log, kept up to date during the build. The organisers ask for a clear note on what was built by hand and what was AI-generated.

## Tools

- **Claude Code (Claude Opus):** ideation, research and planning docs; scaffolding and boilerplate during the build (details below).
- **Adaption Labs API (open-weight models):** the product's own runtime AI (scorecard drafting, resume screening, job posting).

## Log

| When (IST) | Tool | What it did | What I did |
|---|---|---|---|
| Sat 19 Dec, before 14:15 | Claude Code | Researched the event page and the Adaption API docs; brainstormed and critiqued ideas; drafted the planning docs in `docs/` | Chose the direction (mortgage framing, name, stack, Adaption), reviewed and edited the plan |
| Sat 19 Dec, afternoon | Claude Code | Scaffolded the Next.js app, API routes, Mongo models, UI components, prompts and unit tests from the plan in `docs/04-architecture.md` | Set the rules the code had to follow (evidence verified in code, deterministic scoring, blind screening), reviewed the diffs |
| Sat 19 Dec, afternoon | Claude Code (subagent) | Wrote the 20 synthetic sample resumes in `data/samples/resumes.json`, each with an intended tier | Set the mix of tiers and the traps (hidden-gem, buzzword, injection, missing licence) |
| Sat 19 Dec, afternoon | Claude Code | Ran the model bake-off (`npm run bakeoff`, `docs/model-bakeoff.md`) and the eval (`npm run eval`, `docs/eval-results.md`) | Picked the model and the tier policy from the results |

## AI-generated, then reviewed and edited by me

- Most of the TypeScript in `app/`, `components/`, `lib/` and `scripts/`.
- The prompts in `prompts/` (first drafts), and the 20 sample resumes.
- Unit tests in `tests/core.test.ts`.

## Written by me (or heavily rewritten)

- The product rules: the four tiers, what "verified evidence" means, the knockout policy and the weighting model.
- The scoring thresholds and the decision to never auto-decline someone who meets every must-have.
- The demo scorecard for the loan officer role (`data/demo.ts`).

## Decisions I made

- **Open-weight models via Adaption Labs**, not a closed API. After the bake-off: `qwen3.5-397b` for every call, with thinking off for screening (thinking tripled latency to ~100s per resume and didn't improve tier agreement).
- **The model never picks the tier.** It extracts evidence and scores criteria 0–5; code verifies every quote against the resume and computes the score and tier. That makes the result explainable and lets the recruiter re-weight without another model call.
- **Blind screening.** Name, contact details, address and links are removed before scoring.
- **Treat resumes as untrusted input.** Hidden or injected instructions are scanned for and flagged, never obeyed.
- **No accounts.** Each visitor gets their own copy of the demo role, so judges can't overwrite each other's work.
